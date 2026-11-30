/**
 * Agent 01 — Drafter
 * Synthesizes candidate responses grounded strictly in retrieved official chunks.
 * Formulates structured factual claims for Agent 02 (Verifier) to audit.
 */

const { callGemini, SUPPORTED_LANGUAGES } = require('../services/geminiService');

/**
 * Drafts an evidence-backed answer
 * @param {string} query - User question
 * @param {Array<object>} chunks - Retrieved evidence chunks
 * @param {string} langCode - Preferred language code (e.g. 'en-IN', 'te-IN')
 * @returns {Promise<object>} Draft object with claims and citation mapping
 */
async function draftResponse(query, chunks, langCode = 'en-IN') {
  if (!chunks || chunks.length === 0) {
    return {
      draftText: null,
      claims: [],
      evidenceUsed: [],
      status: 'NO_EVIDENCE'
    };
  }

  const primaryChunk = chunks[0];
  const langMeta = SUPPORTED_LANGUAGES[langCode] || SUPPORTED_LANGUAGES['en-IN'];

  // Format context for Drafter
  const contextPassages = chunks.map((c, idx) =>
    `[Source ${idx + 1}] Document: "${c.documentName}", Page: ${c.pageNumber}\nPassage: ${c.text}`
  ).join('\n\n');

  const systemInstruction = `You are Agent 01 (Compliance Drafter) for VisAI.
Your job is to produce an accurate, authoritative answer to the user's visa compliance question based SOLELY on the provided official regulatory passages.
CRITICAL RULES:
1. Ground every single claim in the provided passages.
2. Explicitly cite the document name and page number.
3. If the passages do not answer the question or prohibit the action, state this clearly.
4. Output language: ${langMeta.name} (${langMeta.native}).`;

  const userPrompt = `Official Regulatory Passages:\n${contextPassages}\n\nUser Question: ${query}\n\nDraft the compliance answer with clear page citations:`;

  let draftText = '';
  try {
    draftText = await callGemini(userPrompt, systemInstruction, langCode);
  } catch (err) {
    console.warn('Drafter LLM error, using evidence synthesis:', err.message);
  }

  // If draftText is empty or fallback, synthesize from primary chunk
  if (!draftText || draftText.trim() === '') {
    draftText = `According to ${primaryChunk.documentName} (Page ${primaryChunk.pageNumber}), ${primaryChunk.text}`;
  }

  // Decompose draft into structured claims for verification (filter short/meta sentences, take top 4 core assertions)
  const rawSentences = draftText.split(/(?<=[.?!])\s+/).filter(s => {
    const t = s.trim();
    return t.length > 20 && !t.toLowerCase().startsWith('regarding') && !t.toLowerCase().startsWith('hello');
  });

  const selectedSentences = rawSentences.slice(0, 4);
  const claims = selectedSentences.map((sentence, idx) => ({
    claimId: `clm-${idx + 1}`,
    claimText: sentence.trim(),
    targetDocument: primaryChunk.documentName,
    targetPage: primaryChunk.pageNumber,
    evidencePassage: primaryChunk.text
  }));

  return {
    status: 'DRAFTED',
    draftText,
    claims,
    primaryEvidence: {
      documentName: primaryChunk.documentName,
      page: primaryChunk.pageNumber,
      sourceType: primaryChunk.source || 'Official Document',
      passage: primaryChunk.text,
      version: primaryChunk.version
    },
    evidenceUsed: chunks.map(c => ({
      documentName: c.documentName,
      page: c.pageNumber,
      source: c.source
    }))
  };
}

module.exports = {
  draftResponse
};
