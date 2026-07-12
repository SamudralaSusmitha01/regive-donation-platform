// ============================================================
// Matching engine (Module 2, Weeks 3-4)
//
// Input:  a donor's confirmed item cart + the full list of open
//         NGO demand records (from GET /api/demands)
// Output: NGOs ranked by fit, each with a transparent breakdown
//         of *why* they matched (Module 2's "match transparency"
//         requirement).
// ============================================================

const PRIORITY_WEIGHT = { urgent: 1.0, high: 0.8, medium: 0.6, low: 0.4 };

// Scoring weights - tweak these to change what the engine values most.
const WEIGHTS = {
  quantityFit: 0.4,
  priority: 0.3,
  labelSimilarity: 0.2,
  proximity: 0.1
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

/** Simple word-overlap similarity between two labels (stand-in for real embedding similarity). */
function labelSimilarity(a, b) {
  const wordsA = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const wordsB = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return intersection / union; // Jaccard similarity, 0-1
}

/** Proximity score: 1 = right next door, tapering to 0 by ~50km. Neutral 0.5 if no coordinates available. */
function proximityScore(donorLoc, ngoLat, ngoLon) {
  if (!donorLoc || donorLoc.latitude == null || ngoLat == null || ngoLon == null) {
    return 0.5;
  }
  const km = distanceKm(donorLoc.latitude, donorLoc.longitude, ngoLat, ngoLon);
  const MAX_RELEVANT_KM = 50;
  return Math.max(0, 1 - km / MAX_RELEVANT_KM);
}

/**
 * Scores a single cart item against a single demand record.
 * Returns null if they're not a plausible match at all (different category).
 */
function scoreItemAgainstDemand(item, demand, donorLocation) {
  if (item.category !== demand.category) return null;

  const quantityFit = Math.min(item.quantity / demand.quantity_needed, 1);
  const priority = PRIORITY_WEIGHT[demand.priority] ?? 0.5;
  const label = labelSimilarity(item.label, demand.item_label);
  const proximity = proximityScore(donorLocation, demand.ngo_latitude, demand.ngo_longitude);

  const score =
    WEIGHTS.quantityFit * quantityFit +
    WEIGHTS.priority * priority +
    WEIGHTS.labelSimilarity * label +
    WEIGHTS.proximity * proximity;

  const reasons = [];
  if (quantityFit >= 0.8) reasons.push(`Covers ${Math.round(quantityFit * 100)}% of their need`);
  else if (quantityFit > 0) reasons.push(`Partially covers their need (${Math.round(quantityFit * 100)}%)`);
  if (demand.priority === "urgent" || demand.priority === "high") reasons.push(`Marked ${demand.priority} priority by the NGO`);
  if (label >= 0.5) reasons.push("Item name closely matches what they're asking for");
  if (donorLocation && proximity > 0.6) reasons.push("Nearby, easy pickup distance");

  return {
    itemId: item.id,
    itemLabel: item.label,
    demandId: demand.id,
    demandLabel: demand.item_label,
    category: item.category,
    score: Number((score * 100).toFixed(1)),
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
export function matchCartToNgos(cartItems, demands, donorLocation = null, topN = 5) {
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
        const result = scoreItemAgainstDemand(item, demand, donorLocation);
        if (result && (!best || result.score > best.score)) best = result;
      }
      if (best) matchedItems.push(best);
    }

    if (matchedItems.length === 0) continue;

    const overallScore = Number(
      (matchedItems.reduce((sum, m) => sum + m.score, 0) / matchedItems.length).toFixed(1)
    );

    ngoResults.push({
      ngoId,
      ngoName: ngoDemands[0].ngo_name,
      overallScore,
      itemsMatched: matchedItems.length,
      itemsInCart: cartItems.length,
      matchedItems
    });
  }

  ngoResults.sort((a, b) => b.overallScore - a.overallScore);
  return ngoResults.slice(0, topN);
}
