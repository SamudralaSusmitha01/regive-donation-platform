// ============================================================
// Item-label embeddings
// Safe version with automatic fallback if the transformer fails.
// ============================================================

let embedderPromise = null;
let embedderFailed = false;

const embeddingCache = new Map();
const MAX_CACHE_ENTRIES = 2000;

function normalize(text) {
  return (text || "").trim().toLowerCase();
}

async function getEmbedder() {
  if (embedderFailed) return null;

  if (!embedderPromise) {
    embedderPromise = import("@xenova/transformers")
      .then(({ pipeline }) =>
        pipeline(
          "feature-extraction",
          "Xenova/all-MiniLM-L6-v2"
        )
      )
      .catch((err) => {
        console.error(
          "[Embeddings] Failed to load transformer model."
        );
        console.error(err);

        embedderFailed = true;

        return null;
      });
  }

  return embedderPromise;
}

/**
 * Generate embedding safely.
 * Never throws an error.
 */
async function embedLabel(rawLabel) {

  const key = normalize(rawLabel);

  if (!key) {
    return null;
  }

  if (embeddingCache.has(key)) {
    return embeddingCache.get(key);
  }

  const embedder = await getEmbedder();

  if (!embedder) {
    return null;
  }

  try {

    const output = await embedder(key, {
      pooling: "mean",
      normalize: true
    });

    const vector = Float32Array.from(output.data);

    if (embeddingCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = embeddingCache.keys().next().value;
      embeddingCache.delete(oldestKey);
    }

    embeddingCache.set(key, vector);

    return vector;

  } catch (err) {

    console.error(
      "[Embeddings] Failed generating embedding for:",
      key
    );

    console.error(err);

    return null;
  }
}

function cosineSimilarity(a, b) {

  if (!a || !b) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {

    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];

  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Fallback matching.
 */
function wordOverlapSimilarity(a, b) {

  const wordsA = new Set(
    normalize(a).split(/\W+/).filter(Boolean)
  );

  const wordsB = new Set(
    normalize(b).split(/\W+/).filter(Boolean)
  );

  if (!wordsA.size || !wordsB.size) {
    return 0;
  }

  const intersection =
    [...wordsA].filter((x) => wordsB.has(x)).length;

  const union =
    new Set([...wordsA, ...wordsB]).size;

  return intersection / union;
}

/**
 * Batch embedding generation.
 */
export async function embedLabelsBatch(labels) {

  const unique = [...new Set(labels.map(normalize))];

  const map = new Map();

  for (const label of unique) {

    const vector = await embedLabel(label);

    map.set(label, vector);

  }

  return map;
}

/**
 * Compute similarity.
 */
export function labelSimilarityFromCache(
  labelA,
  labelB,
  embeddingMap
) {

  const vecA = embeddingMap.get(normalize(labelA));
  const vecB = embeddingMap.get(normalize(labelB));

  if (vecA && vecB) {

    return Math.max(
      0,
      cosineSimilarity(vecA, vecB)
    );

  }

  return wordOverlapSimilarity(labelA, labelB);
}