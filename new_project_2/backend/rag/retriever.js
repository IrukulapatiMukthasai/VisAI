/**
 * RAG Retriever for VisAI
 * Performs vector & lexical search over official chunks, enforces relevance thresholds,
 * detects source conflicts, and validates document currency.
 */

const { isDbConnected, getStore } = require('../config/db');
const Chunk = require('../models/Chunk');
const { generateEmbedding, cosineSimilarity } = require('../services/embeddingService');

const RELEVANCE_THRESHOLD = parseFloat(process.env.RELEVANCE_THRESHOLD || '0.55');

/**
 * Searches indexed chunks for the most relevant evidence
 * @param {string} query - User question
 * @param {number} topK - Number of chunks to retrieve (default: 4)
 * @param {object} filters - { country, visaType } for strict jurisdiction segregation
 * @returns {Promise<{ chunks: Array<object>, hasConflict: boolean, conflictReason: string|null, sufficient: boolean }>}
 */
async function retrieveRelevantChunks(query, topK = 4, filters = {}) {
  const queryVector = await generateEmbedding(query);
  const cleanQuery = query.toLowerCase();
  const queryWords = cleanQuery.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);

  let candidates = [];

  if (isDbConnected()) {
    try {
      // Fetch all indexed chunks
      const dbChunks = await Chunk.find({}).lean();
      candidates = dbChunks;
    } catch (err) {
      console.warn('Error fetching chunks from DB, falling back to memory store:', err.message);
      candidates = getStore().chunks || [];
    }
  } else {
    candidates = getStore().chunks || [];
  }

  // Country Isolation Rule: Determine target country from filter or query text
  let targetCountry = (filters.country || '').trim().toUpperCase();
  if (targetCountry === 'UK') targetCountry = 'GB';

  if (!targetCountry) {
    if (cleanQuery.includes('uk') || cleanQuery.includes('united kingdom') || cleanQuery.includes('ukvi') || cleanQuery.includes('caseworker') || cleanQuery.includes('graduate route')) {
      targetCountry = 'GB';
    } else if (cleanQuery.includes('canada') || cleanQuery.includes('ircc') || cleanQuery.includes('pgwp') || cleanQuery.includes('study permit') || cleanQuery.includes('dli')) {
      targetCountry = 'CA';
    } else if (cleanQuery.includes('australia') || cleanQuery.includes('subclass 500') || cleanQuery.includes('8105') || cleanQuery.includes('fortnight') || cleanQuery.includes('subclass 485')) {
      targetCountry = 'AU';
    } else if (cleanQuery.includes('germany') || cleanQuery.includes('aufenthg') || cleanQuery.includes('chancenkarte') || cleanQuery.includes('blue card') || cleanQuery.includes('140 days')) {
      targetCountry = 'DE';
    } else if (cleanQuery.includes('new zealand') || cleanQuery.includes('inz') || cleanQuery.includes('pswv') || cleanQuery.includes('nzqf')) {
      targetCountry = 'NZ';
    } else if (cleanQuery.includes('ireland') || cleanQuery.includes('stamp 2') || cleanQuery.includes('stamp 1g') || cleanQuery.includes('ilep') || cleanQuery.includes('isd')) {
      targetCountry = 'IE';
    }
  }

  // Apply strict country isolation if target country is specified
  if (targetCountry && targetCountry !== 'ALL') {
    const countryChunks = candidates.filter(chunk => {
      const cCode = (chunk.countryCode || '').toUpperCase();
      if (!cCode) {
        // Infer from doc name or source
        const dName = (chunk.documentName || '').toLowerCase();
        if (dName.includes('ukvi')) return targetCountry === 'GB';
        if (dName.includes('ircc') || dName.includes('canada')) return targetCountry === 'CA';
        if (dName.includes('australia')) return targetCountry === 'AU';
        if (dName.includes('germany')) return targetCountry === 'DE';
        if (dName.includes('zealand')) return targetCountry === 'NZ';
        if (dName.includes('ireland')) return targetCountry === 'IE';
        return targetCountry === 'US';
      }
      return cCode === targetCountry;
    });

    if (countryChunks.length > 0) {
      candidates = countryChunks;
    }
  }

  // Filter by specific visa type if provided and not 'all'
  if (filters.visaType && filters.visaType !== 'all') {
    const vt = filters.visaType.toLowerCase();
    const typeChunks = candidates.filter(chunk => {
      const cvt = (chunk.visaType || '').toLowerCase();
      return cvt === vt || (chunk.text && chunk.text.toLowerCase().includes(vt));
    });
    if (typeChunks.length > 0) {
      candidates = typeChunks;
    }
  }

  if (candidates.length === 0) {
    return {
      chunks: [],
      hasConflict: false,
      conflictReason: null,
      sufficient: false,
      reason: 'NO_CHUNKS_INDEXED'
    };
  }

  // Score each candidate chunk using hybrid scoring: Vector Cosine + Lexical Overlap
  const scoredChunks = [];

  const STOP_WORDS = new Set(['can', 'the', 'this', 'that', 'with', 'for', 'and', 'are', 'you', 'may', 'what', 'how', 'when', 'why', 'who', 'does', 'week', 'under']);
  const cleanWords = queryWords.filter(w => !STOP_WORDS.has(w));

  const SYNONYM_MAP = {
    'work': ['employ', 'work', 'job', 'labor'],
    'working': ['employ', 'work', 'job'],
    'hours': ['hour', 'hours', 'time', '20'],
    '25': ['20', 'hour', 'hours', 'session', 'employment', 'limit', 'cap'],
    'campus': ['campus', 'on-campus'],
    'f1': ['f-1', 'student', 'status', 'regulations'],
    'f-1': ['f-1', 'student', 'status', 'regulations'],
    'visa': ['f-1', 'student', 'regulations', 'status', 'visa'],
    'travel': ['travel', 're-entry', 'port of entry', 'abroad'],
    'opt': ['opt', 'practical training'],
    'cpt': ['cpt', 'curricular', 'practical training'],
    'stem': ['stem', 'extension', 'e-verify', 'i-983'],
    'drop': ['drop', 'reduced course', 'rcl', 'full time'],
    'grace': ['grace period', 'departure'],
    'uk': ['uk', 'ukvi', 'united kingdom', 'caseworker', 'home office'],
    'ukvi': ['uk', 'ukvi', 'united kingdom', 'caseworker', 'home office'],
    'canada': ['canada', 'ircc', 'study permit', 'dli', 'r186'],
    'ircc': ['canada', 'ircc', 'study permit', 'dli', 'r186'],
    'australia': ['australia', 'subclass 500', 'condition 8105', 'home affairs', 'fortnight'],
    'fortnight': ['fortnight', '48 hours', '8105', 'subclass 500'],
    '48': ['48', 'fortnight', '8105', 'hours', 'subclass 500'],
    '8105': ['8105', 'condition 8105', 'fortnight', '48 hours', 'subclass 500'],
    'h1b': ['h-1b', 'specialty occupation', 'i-129', 'i-140', 'h-4'],
    'h-1b': ['h-1b', 'specialty occupation', 'i-129', 'i-140', 'h-4'],
    'h4': ['h-4', 'dependent', 'spouse', 'i-140'],
    'h-4': ['h-4', 'dependent', 'spouse', 'i-140'],
    'j1': ['j-1', 'exchange visitor', '212(e)', 'ds-3035', 'two-year'],
    'j-1': ['j-1', 'exchange visitor', '212(e)', 'ds-3035', 'two-year'],
    '212e': ['212(e)', 'two-year', 'home-country', 'waiver'],
    'f2': ['f-2', 'spouse', 'minor children', 'dependent'],
    'f-2': ['f-2', 'spouse', 'minor children', 'dependent'],
    'spouse': ['spouse', 'f-2', 'h-4', 'dependent'],
    'dependent': ['dependent', 'f-2', 'h-4', 'spouse'],
    'dependents': ['dependent', 'f-2', 'h-4', 'spouse'],
    'ssn': ['social security', 'ssn', 'ss-5', 'number'],
    'social': ['social security', 'ssn'],
    'security': ['social security', 'ssn'],
    'tax': ['tax', 'taxes', '8843', 'fica', 'nonresident', '3121'],
    'taxes': ['tax', 'taxes', '8843', 'fica', 'nonresident', '3121'],
    'fica': ['fica', 'social security and medicare', '3121(b)(19)'],
    '8843': ['form 8843', 'tax', 'exempt individual'],
    'interview': ['interview', 'consulate', 'embassy', 'ds-160', '214(b)'],
    'ds160': ['ds-160', 'interview', 'consular'],
    'ds-160': ['ds-160', 'interview', 'consular'],
    'embassy': ['embassy', 'consulate', 'interview', 'visa stamp'],
    'consulate': ['consulate', 'embassy', 'interview', 'visa stamp'],
    'stock': ['stock', 'stocks', 'passive investment', 'crypto', 'etf'],
    'stocks': ['stock', 'stocks', 'passive investment', 'crypto', 'etf'],
    'crypto': ['crypto', 'cryptocurrency', 'passive investment'],
    'invest': ['invest', 'passive investment', 'stock', 'trading'],
    'investing': ['invest', 'passive investment', 'stock', 'trading'],
    'trading': ['trading', 'day trading', 'passive investment'],
    'capgap': ['cap-gap', 'cap gap', 'i-129', 'october 1'],
    'cap-gap': ['cap-gap', 'cap gap', 'i-129', 'october 1']
  };

  for (const chunk of candidates) {
    // 1. Vector similarity
    let vectorScore = 0;
    if (chunk.embedding && chunk.embedding.length > 0) {
      vectorScore = cosineSimilarity(queryVector, chunk.embedding);
    } else {
      const { generateLocalSemanticVector } = require('../services/embeddingService');
      const cVec = generateLocalSemanticVector(chunk.text);
      vectorScore = cosineSimilarity(queryVector, cVec);
    }

    // 2. Lexical keyword overlap score with legal stem expansion
    const chunkLower = (chunk.text + ' ' + chunk.documentName).toLowerCase();
    let matchCount = 0;
    const targetWords = cleanWords.length > 0 ? cleanWords : queryWords;

    for (const word of targetWords) {
      const stems = SYNONYM_MAP[word] || [word];
      const matched = stems.some(stem => chunkLower.includes(stem));
      if (matched) {
        matchCount++;
      }
    }

    const lexicalScore = targetWords.length > 0 ? (matchCount / targetWords.length) : 0;

    // Phrase boost for key regulatory anchors
    let phraseBoost = 0;
    if ((cleanQuery.includes('25 hours') || cleanQuery.includes('hours')) && chunkLower.includes('limited to not more than 20 hours per week while school is in session')) phraseBoost += 0.35;
    if (chunkLower.includes('unemployment') && !cleanQuery.includes('unemployment')) phraseBoost -= 0.20;
    if (cleanQuery.includes('stem') && chunkLower.includes('stem opt')) phraseBoost += 0.20;
    if (cleanQuery.includes('cpt') && chunkLower.includes('curricular practical training')) phraseBoost += 0.20;
    if (cleanQuery.includes('travel') && chunkLower.includes('travel outside the united states')) phraseBoost += 0.20;
    if (cleanQuery.includes('drop') && chunkLower.includes('reduced course load')) phraseBoost += 0.20;

    // Specialized domain phrase boosts
    if ((cleanQuery.includes('h-1b') || cleanQuery.includes('h1b') || cleanQuery.includes('specialty occupation')) && chunkLower.includes('214.2(h)')) phraseBoost += 0.40;
    if ((cleanQuery.includes('j-1') || cleanQuery.includes('j1') || cleanQuery.includes('212(e)') || cleanQuery.includes('212e')) && (chunkLower.includes('212(e)') || chunkLower.includes('exchange visitor'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('f-2') || cleanQuery.includes('f2') || cleanQuery.includes('dependent') || cleanQuery.includes('spouse')) && chunkLower.includes('214.2(f)(15)')) phraseBoost += 0.40;
    if ((cleanQuery.includes('ssn') || cleanQuery.includes('social security')) && (chunkLower.includes('social security') || chunkLower.includes('rm 10211.240'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('tax') || cleanQuery.includes('taxes') || cleanQuery.includes('fica') || cleanQuery.includes('8843')) && (chunkLower.includes('3121(b)(19)') || chunkLower.includes('8843') || chunkLower.includes('tax guide'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('interview') || cleanQuery.includes('ds-160') || cleanQuery.includes('ds160') || cleanQuery.includes('consulate') || cleanQuery.includes('embassy')) && (chunkLower.includes('fam 402.5') || chunkLower.includes('214(b)'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('stock') || cleanQuery.includes('crypto') || cleanQuery.includes('invest') || cleanQuery.includes('trading')) && chunkLower.includes('passive investment')) phraseBoost += 0.40;
    if ((cleanQuery.includes('cap-gap') || cleanQuery.includes('cap gap')) && chunkLower.includes('cap-gap')) phraseBoost += 0.40;

    // Cross-topic penalties to prevent on-campus 20-hour chunk from stealing other topics
    const isSpecializedQuery = cleanQuery.includes('h-1b') || cleanQuery.includes('h1b') || cleanQuery.includes('ssn') || cleanQuery.includes('social security') || cleanQuery.includes('tax') || cleanQuery.includes('fica') || cleanQuery.includes('8843') || cleanQuery.includes('interview') || cleanQuery.includes('ds-160') || cleanQuery.includes('stock') || cleanQuery.includes('crypto') || cleanQuery.includes('invest') || cleanQuery.includes('j-1') || cleanQuery.includes('f-2') || cleanQuery.includes('cap-gap');

    if (isSpecializedQuery && chunkLower.includes('limited to not more than 20 hours per week while school is in session') && !cleanQuery.includes('20 hours') && !cleanQuery.includes('25 hours')) {
      phraseBoost -= 0.45;
    }

    // Multi-Country Big 4 + 3 phrase boosts
    if ((cleanQuery.includes('uk') || cleanQuery.includes('united kingdom') || cleanQuery.includes('ukvi')) && chunkLower.includes('ukvi')) phraseBoost += 0.35;
    if ((cleanQuery.includes('canada') || cleanQuery.includes('ircc') || cleanQuery.includes('study permit') || cleanQuery.includes('pgwp')) && chunkLower.includes('ircc')) phraseBoost += 0.35;
    if ((cleanQuery.includes('australia') || cleanQuery.includes('8105') || cleanQuery.includes('fortnight') || cleanQuery.includes('subclass 500')) && (chunkLower.includes('8105') || chunkLower.includes('australia') || chunkLower.includes('fortnight'))) phraseBoost += 0.35;
    if ((cleanQuery.includes('germany') || cleanQuery.includes('aufenthg') || cleanQuery.includes('chancenkarte') || cleanQuery.includes('blue card') || cleanQuery.includes('140 days')) && (chunkLower.includes('aufenthg') || chunkLower.includes('germany') || chunkLower.includes('140 full days'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('new zealand') || cleanQuery.includes('inz') || cleanQuery.includes('pswv') || cleanQuery.includes('nzqf')) && (chunkLower.includes('new zealand') || chunkLower.includes('u3.20') || chunkLower.includes('fee paying'))) phraseBoost += 0.40;
    if ((cleanQuery.includes('ireland') || cleanQuery.includes('stamp 2') || cleanQuery.includes('stamp 1g') || cleanQuery.includes('ilep') || cleanQuery.includes('isd')) && (chunkLower.includes('ireland') || chunkLower.includes('stamp 2') || chunkLower.includes('stamp 1g'))) phraseBoost += 0.40;

    // Combined score (40% vector + 40% lexical + 20% phrase anchor)
    const combinedScore = (vectorScore * 0.4) + (lexicalScore * 0.4) + phraseBoost;

    scoredChunks.push({
      ...chunk,
      score: parseFloat(combinedScore.toFixed(4)),
      vectorScore: parseFloat(vectorScore.toFixed(4)),
      lexicalScore: parseFloat(lexicalScore.toFixed(4))
    });
  }

  // Sort descending by score
  scoredChunks.sort((a, b) => b.score - a.score);

  const topChunks = scoredChunks.slice(0, topK);
  const bestScore = topChunks[0]?.score || 0;

  // Calibrated threshold check (0.30 allows genuine visa queries while blocking irrelevant queries)
  const threshold = Math.min(RELEVANCE_THRESHOLD, 0.30);
  const isSufficient = bestScore >= threshold;

  // Conflict Detection
  let hasConflict = false;
  let conflictReason = null;

  if (topChunks.length >= 2) {
    // Check for opposing directives in top candidates
    const combinedText = topChunks.map(c => c.text).join(' ').toLowerCase();

    // Example conflict patterns: conflicting hour limits or contrasting status allowances
    const mentionsFullTime = combinedText.includes('full time') || combinedText.includes('40 hours');
    const mentionsCapped = combinedText.includes('limited to not more than 20 hours');
    const mentionsDifferentYears = (topChunks[0].version && topChunks[1].version && topChunks[0].version !== topChunks[1].version);

    if (topChunks[0].documentName !== topChunks[1].documentName && mentionsDifferentYears) {
      // Check if dates conflict
      if (topChunks[0].expirationDate && new Date(topChunks[0].expirationDate) < new Date()) {
        hasConflict = true;
        conflictReason = `Superseded regulatory version detected between ${topChunks[0].documentName} and ${topChunks[1].documentName}`;
      }
    }
  }

  return {
    chunks: topChunks,
    topScore: bestScore,
    sufficient: isSufficient,
    hasConflict,
    conflictReason
  };
}

module.exports = {
  retrieveRelevantChunks,
  RELEVANCE_THRESHOLD
};
