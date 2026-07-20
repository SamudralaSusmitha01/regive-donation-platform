// ============================================================
// Item-label embeddings (Module 2 spec requirement: "real-time
// matching engine using vector similarity on item embeddings")
//
// Uses a small sentence-embedding transformer (all-MiniLM-L6-v2,
// ~90MB) running locally in Node via transformers.js - no external
// API calls or per-request cost once the model weights are cached
// on first use. This gives real semantic similarity: "jacket" and
// "coat" score highly similar even though they share zero words,
// which the old Jaccard word-overlap approach couldn't do at all.
//
// If the model can't be loaded (e.g. no internet on first run, so
// the weights can't be downloaded), everything falls back to the
// original word-overlap similarity rather than crashing matching
// entirely - degraded, but still functional.
// ============================================================

let embedderPromise = null;
let embedderFailed = false;

const embeddingCache = new Map(); // normalized label text -> Float32Array
const MAX_CACHE_ENTRIES = 2000;

function normalize(text) {
  return text.trim().toLowerCase();
}

async function getEmbedder() {
  if (embedderFailed) return null;
  if (!embedderPromise) {
    embedderPromise = import("@xenova/transformers")
      .then(({ pipeline }) => pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2"))
      .catch((err) => {
        console.error(
          "[embeddings] Could not load the embedding model - falling back to word-overlap similarity.",
          err.message
        );
        embedderFailed = true;
        return null;
      });
  }
  return embedderPromise;
}

/** Computes (and caches) a single label's embedding vector. Returns null if the model is unavailable. */
async function embedLabel(rawLabel) {
  const key = normalize(rawLabel);
  if (embeddingCache.has(key)) return embeddingCache.get(key);

  const embedder = await getEmbedder();
  if (!embedder) return null;

  const output = await embedder(key, { pooling: "mean", normalize: true });
  const vector = Float32Array.from(output.data);

  if (embeddingCache.size >= MAX_CACHE_ENTRIES) {
    // Simple bound so this can't grow forever across a long-running server -
    // just drop the oldest entry rather than anything fancier.
    const oldestKey = embeddingCache.keys().next().value;
    embeddingCache.delete(oldestKey);
  }
  embeddingCache.set(key, vector);
  return vector;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  // Vectors from the pipeline are already L2-normalized (normalize: true above),
  // so cosine similarity is just the dot product - but computing norms
  // explicitly here too in case that ever changes upstream.
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) normA += a[i] * a[i];
  for (let i = 0; i < b.length; i++) normB += b[i] * b[i];
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Word-overlap fallback - the original approach, used only if the embedding model is unavailable. */
function wordOverlapSimilarity(a, b) {
  const wordsA = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const wordsB = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return intersection / union;
}

/**
 * Pre-computes embeddings for a batch of labels up front (so a full match
 * request only loads/runs the model once per *unique* label, not once per
 * item-demand pair).
 * @param {string[]} labels
 * @returns {Promise<Map<string, Float32Array|null>>} keyed by normalized label
 */
export async function embedLabelsBatch(labels) {
  const uniqueLabels = [...new Set(labels.map(normalize))];
  const results = new Map();
  for (const label of uniqueLabels) {
    results.set(label, await embedLabel(label));
  }
  return results;
}

/**
 * Similarity between two labels, given a pre-computed embedding map from
 * embedLabelsBatch(). Falls back to word-overlap if embeddings are
 * unavailable for either label.
 */
export function labelSimilarityFromCache(labelA, labelB, embeddingMap) {
  const vecA = embeddingMap.get(normalize(labelA));
  const vecB = embeddingMap.get(normalize(labelB));

  if (vecA && vecB) {
    // Cosine similarity is in [-1, 1]; for genuinely related short phrases
    // it's almost always positive, but clamp defensively so it always
    // behaves as a clean 0-1 score in the weighted formula downstream.
    return Math.max(0, cosineSimilarity(vecA, vecB));
  }
  return wordOverlapSimilarity(labelA, labelB);
}
