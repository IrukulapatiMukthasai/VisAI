/**
 * Chunking Service for VisAI
 * Splits document pages into semantic chunks of 250-400 words with 50-word overlap,
 * preserving exact page numbers and document metadata.
 */

const crypto = require('crypto');

/**
 * Creates overlapping chunks from an array of pages
 * @param {Array<{ pageNumber: number, text: string }>} pages
 * @param {object} docMeta { documentId, documentName, source, version, effectiveDate, expirationDate }
 * @param {number} chunkSizeWords - target words per chunk (default 300)
 * @param {number} overlapWords - overlap words (default 50)
 * @returns {Array<object>} Array of chunk objects
 */
function createChunks(pages, docMeta, chunkSizeWords = 300, overlapWords = 50) {
  const allChunks = [];
  let chunkIndex = 1;

  for (const page of pages) {
    const pageWords = page.text.split(/\s+/).filter(Boolean);

    if (pageWords.length === 0) continue;

    // If page is short, keep it as a single chunk
    if (pageWords.length <= chunkSizeWords) {
      const chunkText = pageWords.join(' ');
      const chunkHash = crypto.createHash('sha256').update(chunkText).digest('hex').substring(0, 16);

      allChunks.push({
        _id: `chk-${docMeta.documentId}-${page.pageNumber}-${chunkIndex++}`,
        documentId: docMeta.documentId,
        documentName: docMeta.documentName,
        pageNumber: page.pageNumber,
        text: chunkText,
        source: docMeta.source || 'Official Document',
        version: docMeta.version || '2024.1',
        effectiveDate: docMeta.effectiveDate || new Date(),
        expirationDate: docMeta.expirationDate || null,
        wordCount: pageWords.length,
        hash: chunkHash,
        indexedAt: new Date()
      });
      continue;
    }

    // Sliding window with overlap
    let start = 0;
    while (start < pageWords.length) {
      const end = Math.min(start + chunkSizeWords, pageWords.length);
      const chunkWords = pageWords.slice(start, end);
      const chunkText = chunkWords.join(' ');
      const chunkHash = crypto.createHash('sha256').update(chunkText).digest('hex').substring(0, 16);

      allChunks.push({
        _id: `chk-${docMeta.documentId}-${page.pageNumber}-${chunkIndex++}`,
        documentId: docMeta.documentId,
        documentName: docMeta.documentName,
        pageNumber: page.pageNumber,
        text: chunkText,
        source: docMeta.source || 'Official Document',
        version: docMeta.version || '2024.1',
        effectiveDate: docMeta.effectiveDate || new Date(),
        expirationDate: docMeta.expirationDate || null,
        wordCount: chunkWords.length,
        hash: chunkHash,
        indexedAt: new Date()
      });

      if (end >= pageWords.length) break;
      start += (chunkSizeWords - overlapWords);
    }
  }

  return allChunks;
}

module.exports = {
  createChunks
};

