/**
 * Embedding Service for VisAI
 * Generates vector representations using Google Gemini text-embedding-004 or local semantic vectorizer.
 */

const crypto = require('crypto');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-004';

/**
 * Generates an embedding vector for a given text
 * @param {string} text
 * @returns {Promise<number[]>} Vector of numbers
 */
async function generateEmbedding(text) {
  if (!text || typeof text !== 'string') {
    return new Array(128).fill(0);
  }

  // Try Gemini text-embedding-004 if key is available
  if (GEMINI_API_KEY && !GEMINI_API_KEY.includes('your_gemini_api_key')) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${GEMINI_API_KEY}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: `models/${EMBEDDING_MODEL}`,
          content: { parts: [{ text: text.substring(0, 2048) }] }
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.embedding?.values) {
          return data.embedding.values;
        }
      }
    } catch (err) {
      console.warn(`[Embedding API] Error (${err.message}). Using local semantic vector.`);
    }
  }

  // Fallback deterministic semantic vector (128 dimensions)
  return generateLocalSemanticVector(text);
}

/**
 * Computes a normalized 128-dimension semantic vector using hashed character n-grams and bag-of-words
 */
function generateLocalSemanticVector(text) {
  const DIMENSIONS = 128;
  const vector = new Array(DIMENSIONS).fill(0);

  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = clean.split(/\s+/).filter(Boolean);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    // Hash word to dimension index
    const hash = crypto.createHash('md5').update(word).digest();
    const idx = (hash[0] + (hash[1] << 8)) % DIMENSIONS;
    const sign = (hash[2] % 2 === 0) ? 1 : -1;
    vector[idx] += sign * (1 + Math.log(1 + 1 / (i + 1)));

    // Bigram context
    if (i < words.length - 1) {
      const bigram = `${word}_${words[i + 1]}`;
      const bHash = crypto.createHash('md5').update(bigram).digest();
      const bIdx = (bHash[0] + (bHash[1] << 8)) % DIMENSIONS;
      const bSign = (bHash[2] % 2 === 0) ? 1 : -1;
      vector[bIdx] += bSign * 1.5;
    }
  }

  // Normalize vector to unit length (L2 norm)
  let sumSq = 0;
  for (let v of vector) sumSq += v * v;
  const norm = Math.sqrt(sumSq);

  if (norm > 0) {
    for (let i = 0; i < DIMENSIONS; i++) {
      vector[i] = vector[i] / norm;
    }
  }

  return vector;
}

/**
 * Computes cosine similarity between two vectors
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;

  const minLen = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < minLen; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
}

module.exports = {
  generateEmbedding,
  generateLocalSemanticVector,
  cosineSimilarity
};

