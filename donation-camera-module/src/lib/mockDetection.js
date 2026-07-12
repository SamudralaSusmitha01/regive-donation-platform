// Mock detection pipeline.
//
// This stands in for the real object detection model (MobileNet / YOLOv8
// Nano) mentioned in Module 1. It deliberately mirrors the response shape
// a real inference call would return, so swapping this out later is a
// one-file change - nothing in the UI needs to know the difference.
//
// Real version later would look like:
//   const res = await fetch('/api/detect', { method: 'POST', body: formData });
//   return res.json();

const CATALOG = [
  { category: "clothing", labels: ["T-shirt", "Jacket", "Jeans", "Sweater"] },
  { category: "food", labels: ["Canned beans", "Rice bag", "Pasta box", "Cooking oil"] },
  { category: "books", labels: ["Novel", "Textbook", "Children's book"] },
  { category: "electronics", labels: ["Mobile phone", "Laptop charger", "Headphones"] },
  { category: "furniture", labels: ["Wooden chair", "Side table", "Bookshelf"] },
  { category: "utensils", labels: ["Cooking pot", "Plate set", "Cutlery set"] }
];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function pickRandom(arr) {
  return arr[randomInt(0, arr.length - 1)];
}

/**
 * Simulates running one photo through an object detection model.
 * Returns 1-3 fake detections with plausible confidence scores.
 */
function detectItemsInPhoto(photo) {
  const detectionCount = randomInt(1, 3);
  const detections = [];

  for (let i = 0; i < detectionCount; i++) {
    const group = pickRandom(CATALOG);
    const label = pickRandom(group.labels);
    detections.push({
      id: `${photo.id}-det-${i}`,
      sourcePhotoId: photo.id,
      sourceThumbnail: photo.dataUrl,
      category: group.category,
      label,
      quantity: randomInt(1, 4),
      confidence: Number(randomBetween(0.62, 0.98).toFixed(2))
    });
  }

  return detections;
}

/**
 * Runs "detection" across all captured photos.
 * Resolves after a simulated delay so the UI's loading state is real
 * to test against.
 */
export function runDetection(photos, { delayMs = 1200 } = {}) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const results = photos.flatMap(detectItemsInPhoto);
      resolve(results);
    }, delayMs);
  });
}

export const ITEM_CATEGORIES = CATALOG.map((c) => c.category);
