// ============================================================
// Matching engine (Module 2, Weeks 3-4)
//
// Input:  a donor's confirmed item cart + the full list of open
//         NGO demand records (from GET /api/demands)
// Output: NGOs ranked by fit, each with a transparent breakdown
//         of *why* they matched (Module 2's "match transparency"
//         requirement).
// ============================================================

import { embedLabelsBatch, labelSimilarityFromCache } from "./embeddings.js";

const PRIORITY_WEIGHT = { urgent: 1.0, high: 0.8, medium: 0.6, low: 0.4 };

// Scoring weights - tweak these to change what the engine values most.
const WEIGHTS = {
  quantityFit: 0.25,
  priority: 0.30,
  labelSimilarity: 0.20,
  proximity: 0.15
};

/** Haversine distance in km between two lat/long points. */
function distanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Proximity score: 1 = right next door, tapering to 0 by ~50km. Neutral 0.5
 * if no coordinates available. Also returns the raw distance in km so it
 * can be shown to the donor directly (e.g. "3.2 km away"), not just folded
 * into an opaque score.
 */
function proximityScore(donorLoc, ngoLat, ngoLon) {
  if (!donorLoc || donorLoc.latitude == null || ngoLat == null || ngoLon == null) {
    return { score: 0.5, km: null };
  }
  const km = distanceKm(donorLoc.latitude, donorLoc.longitude, ngoLat, ngoLon);
  const MAX_RELEVANT_KM = 50;
  return { score: Math.max(0, 1 - km / MAX_RELEVANT_KM), km: Number(km.toFixed(1)) };
}

/**
 * Scores a single cart item against a single demand record.
 * Returns null if they're not a plausible match at all (different category).
 */
function scoreItemAgainstDemand(item, demand, donorLocation, embeddingMap) {
  if (item.category !== demand.category) return null;

  const donated = Number(item.quantity || 1);
const needed = Number(demand.quantity_needed || 1);

const quantityFit =
    Math.min(donated, needed) /
    Math.max(donated, needed);
  const priority = PRIORITY_WEIGHT[demand.priority] ?? 0.5;
  const label = labelSimilarityFromCache(item.label, demand.item_label, embeddingMap);
  const { score: proximity, km: distanceKmValue } = proximityScore(
    donorLocation,
    demand.ngo_latitude,
    demand.ngo_longitude
  );

  const score =
    WEIGHTS.quantityFit * quantityFit +
    WEIGHTS.priority * priority +
    WEIGHTS.labelSimilarity * label +
    WEIGHTS.proximity * proximity;

  const reasons = [];

reasons.push(`Category matched: ${item.category}`);

if (quantityFit >= 0.9)
    reasons.push("Excellent quantity match");

else if (quantityFit >= 0.6)
    reasons.push("Good quantity match");

else
    reasons.push("Partial quantity match");

if (demand.priority === "urgent")
    reasons.push("NGO marked this requirement as URGENT");

else if (demand.priority === "high")
    reasons.push("High priority requirement");

if (label >= 0.85)
    reasons.push("Very strong AI semantic similarity");

else if (label >= 0.6)
    reasons.push("Good semantic similarity");

if (distanceKmValue != null)
    reasons.push(`${distanceKmValue} km from donor`);

  return {
    itemId: item.id,
    itemLabel: item.label,
    demandId: demand.id,
    demandLabel: demand.item_label,
    category: item.category,
    score: Number((score * 100).toFixed(1)),
    distanceKm: distanceKmValue,
    reasons
  };
}

/**
 * Matches a full donor cart against all open demand records, grouped and
 * ranked by NGO.
 *
 * @param {Array} cartItems   - [{ id, category, label, quantity }]
 * @param {Array} demands     - rows from GET /api/demands (joined with ngo_name, ngo_latitude, ngo_longitude)
 * @param {Object} [donorLocation] - { latitude, longitude }, optional
 * @param {number} [topN]     - how many NGOs to return, default 5
 */
export async function matchCartToNgos(cartItems, demands, donorLocation = null, topN = 5) {
  // Embed every distinct label once up front, rather than once per
  // item-demand pair - this is what keeps a full match request fast even
  // though embedding a string isn't free.
  const allLabels = [...cartItems.map((i) => i.label), ...demands.map((d) => d.item_label)];
  const embeddingMap = await embedLabelsBatch(allLabels);

  const demandsByNgo = new Map();
  for (const demand of demands) {
    if (!demandsByNgo.has(demand.ngo_id)) demandsByNgo.set(demand.ngo_id, []);
    demandsByNgo.get(demand.ngo_id).push(demand);
  }

  const ngoResults = [];

  for (const [ngoId, ngoDemands] of demandsByNgo) {
    const matchedItems = [];

    for (const item of cartItems) {
      // For this cart item, find this NGO's best-fitting demand record.
      let best = null;
      for (const demand of ngoDemands) {
        const result = scoreItemAgainstDemand(item, demand, donorLocation, embeddingMap);
        if (result && (!best || result.score > best.score)) best = result;
      }
      if (best) matchedItems.push(best);
    }

    if (matchedItems.length === 0) continue;

  const overallScore = Number(
  (
    matchedItems.reduce((sum, m) => sum + m.score, 0) /
    matchedItems.length
  ).toFixed(1)
);

// Confidence Grade
let grade = "C";

if (overallScore >= 90) {
  grade = "A+";
} else if (overallScore >= 80) {
  grade = "A";
} else if (overallScore >= 70) {
  grade = "B";
} else if (overallScore >= 60) {
  grade = "C";
} else {
  grade = "D";
}

// Distance is the same for every item matched to this NGO
const distanceKm =
  matchedItems.find((m) => m.distanceKm != null)?.distanceKm ?? null;

ngoResults.push({
  ngoId,
  ngoName: ngoDemands[0].ngo_name,
  overallScore,
  confidence: `${overallScore}%`,
  grade,
  distanceKm,
  itemsMatched: matchedItems.length,
  itemsInCart: cartItems.length,
  matchedItems,
});
  }

  ngoResults.sort((a, b) => b.overallScore - a.overallScore);
  return ngoResults.slice(0, topN);
}
