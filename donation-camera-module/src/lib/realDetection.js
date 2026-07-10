import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";

// The model (~6MB) downloads once on first use and is cached by the
// browser after that. Loading it is the slow part, not detection itself.
let modelPromise = null;

function getModel() {
  if (!modelPromise) {
    modelPromise = cocoSsd.load();
  }
  return modelPromise;
}

/** Call this early (e.g. when the app starts) to warm up the model before the donor needs it. */
export function preloadModel() {
  return getModel();
}

// COCO-SSD recognizes 80 general object classes. This maps the ones
// relevant to donations onto our category taxonomy. Anything not listed
// here (COCO has many classes irrelevant to donations, e.g. "airplane")
// falls back to "other".
const CATEGORY_MAP = {
  book: "books",
  "cell phone": "electronics",
  laptop: "electronics",
  keyboard: "electronics",
  mouse: "electronics",
  tv: "electronics",
  remote: "electronics",
  chair: "furniture",
  couch: "furniture",
  bed: "furniture",
  "dining table": "furniture",
  bowl: "utensils",
  cup: "utensils",
  "wine glass": "utensils",
  fork: "utensils",
  knife: "utensils",
  spoon: "utensils",
  bottle: "utensils",
  backpack: "clothing",
  handbag: "clothing",
  tie: "clothing",
  suitcase: "clothing",
  banana: "food",
  apple: "food",
  sandwich: "food",
  orange: "food",
  broccoli: "food",
  carrot: "food",
  pizza: "food",
  donut: "food",
  cake: "food"
};

function mapToCategory(cocoLabel) {
  return CATEGORY_MAP[cocoLabel] || null;
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

const MIN_CONFIDENCE = 0.35;

async function detectItemsInPhoto(photo, model) {
  const img = await loadImage(photo.dataUrl);
  const predictions = await model.detect(img);

  // Debug: log everything the model saw, before filtering, so we can see
  // what's actually happening (open browser dev tools console to view).
  console.log(
    `[detection] ${predictions.length} raw prediction(s):`,
    predictions.map((p) => `${p.class} (${(p.score * 100).toFixed(0)}%)`)
  );

  // Group repeated detections of the same object into one line with a quantity.
  const grouped = new Map();
  for (const p of predictions) {
    if (p.score < MIN_CONFIDENCE) continue;

    const category = mapToCategory(p.class);
    if (!category) continue; // not a donation-relevant class (person, animals, vehicles, etc.) - skip it

    if (!grouped.has(p.class)) {
      grouped.set(p.class, { label: p.class, category, quantity: 0, confidence: 0 });
    }
    const g = grouped.get(p.class);
    g.quantity += 1;
    g.confidence = Math.max(g.confidence, p.score);
  }

  return [...grouped.values()].map((g, i) => ({
    id: `${photo.id}-det-${i}`,
    sourcePhotoId: photo.id,
    sourceThumbnail: photo.dataUrl,
    category: g.category,
    label: g.label.charAt(0).toUpperCase() + g.label.slice(1),
    quantity: g.quantity,
    confidence: Number(g.confidence.toFixed(2))
  }));
}

/**
 * Runs real detection (COCO-SSD) across all captured photos.
 * Same return shape as the mock, so it's a drop-in replacement.
 */
export async function runDetection(photos) {
  const model = await getModel();
  const results = await Promise.all(photos.map((p) => detectItemsInPhoto(p, model)));
  return results.flat();
}
