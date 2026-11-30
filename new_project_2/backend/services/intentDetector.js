/**
 * Intent Classifier for VisAI
 * Distinguishes general conversational chat, voice commands, document retrieval, and visa compliance checks.
 */

const GENERAL_GREETINGS = [
  'hi', 'hello', 'hey', 'namaste', 'vanakkam', 'namaskaram', 'greetings',
  'good morning', 'good afternoon', 'good evening', 'how are you', 'how do you do',
  'who are you', 'what is your name', 'what can you do', 'what are you',
  'thank you', 'thanks', 'bye', 'goodbye', 'see you', 'cool', 'nice', 'awesome', 'ok', 'okay'
];

const VOICE_COMMAND_PATTERNS = [
  /(?:change|switch|set)\s+(?:language|lang)\s+to\s+([a-zA-Z]+)/i,
  /(?:speak|talk)\s+in\s+([a-zA-Z]+)/i,
  /(?:mute|silence|turn off|disable)\s+(?:voice|speech|audio)/i,
  /(?:unmute|enable|turn on)\s+(?:voice|speech|audio)/i,
  /(?:stop|pause)\s+(?:speaking|talking|reading)/i,
  /(?:repeat|read again|speak again|say that again)/i,
  /(?:start\s+a?\s*new\s+chat|new\s+conversation|new\s+chat)/i,
  /(?:clear\s+(?:the\s+)?chat|clear\s+conversation|clear\s+history)/i
];

const EMAIL_DRAFT_PATTERNS = [
  /(?:write|draft|compose|prepare|create)\s+(?:an?\s+)?(?:email|letter|draft)\s+(?:to|for|asking|requesting)/i,
  /^(?:write|draft)\s+(?:an?\s+)?email/i,
  /^(?:cpt application request|opt application inquiry|stem opt extension request|travel signature request|reduced course load request|program extension request|ssn support letter|status verification letter)$/i,
  /(?:email|letter)\s+template\s+(?:for|to|about)/i
];

const VISA_KEYWORDS = [
  'visa', 'visas', 'f-1', 'f1', 'opt', 'cpt', 'stem', 'i-20', 'i20', 'i-765', 'i765', 'i-983', 'i983', 'sevis', 'dso',
  'work', 'working', 'job', 'employment', 'hours', '20 hours', '25 hours', '40 hours', 'fortnight',
  'on campus', 'off campus', 'unauthorized', 'internship', 'grace period', 'travel',
  're-entry', 'reduced course load', 'rcl', 'status', 'out of status', 'full time', 'part time',
  'drop below', 'credits', 'regulations', '8 cfr', 'uscis', 'ice', 'sevp', 'dhs',
  'under the table', 'cash in hand', 'unpaid', 'volunteer',
  'h-1b', 'h1b', 'h-4', 'h4', 'j-1', 'j1', 'b-1', 'b1', 'b-2', 'b2', 'l-1', 'l1', 'o-1', 'o1', 'f-2', 'f2',
  'cap-gap', 'cap gap', 'lottery', 'prevailing wage', 'lca', 'ead', 'green card', 'permanent residency',
  'interview', 'consulate', 'embassy', 'ds-160', 'ds160', 'sevis fee', 'i-901', 'stamping', '221g', '221(g)', 'dropbox',
  'tax', 'taxes', 'sprintax', '8843', '1040-nr', 'ssn', 'social security', 'itin', 'fica',
  'driver license', 'license', 'bank', 'invest', 'investing', 'stocks', 'crypto', 'day trading',
  'uk', 'ukvi', 'united kingdom', 'student route', 'graduate route', 'caseworker',
  'canada', 'ircc', 'study permit', 'pgwp', 'dli', 'r186',
  'australia', 'subclass 500', 'condition 8105', 'home affairs', 'subclass 485',
  'europe', 'schengen', 'germany', 'chancenkarte', 'blue card', 'port of entry', 'i-94'
];

/**
 * Detects query intent
 * @param {string} text - User input string
 * @returns {object} { intent, details, confidence }
 */
function detectIntent(text) {
  if (!text || typeof text !== 'string') {
    return { intent: 'GENERAL_CONVERSATION', confidence: 1.0 };
  }

  const clean = text.trim();
  const lower = clean.toLowerCase();

  // 1. Check Voice Command Patterns
  for (const pattern of VOICE_COMMAND_PATTERNS) {
    const match = lower.match(pattern);
    if (match) {
      return {
        intent: 'VOICE_COMMAND',
        confidence: 0.98,
        commandText: clean,
        targetValue: match[1] ? match[1].toLowerCase() : null
      };
    }
  }

  // 1b. Check Email Drafting Intent
  for (const pattern of EMAIL_DRAFT_PATTERNS) {
    if (pattern.test(lower)) {
      return {
        intent: 'EMAIL_DRAFTING',
        confidence: 0.98,
        topic: clean
      };
    }
  }

  // 2. Check Document Query Intent
  if (/^(show|find|get|open|display|download)\s+(the\s+)?(document|pdf|file|regulation|guidance|8 cfr)/i.test(lower) ||
    lower.includes('show document') || lower.includes('list documents')) {
    return {
      intent: 'DOCUMENT_QUERY',
      confidence: 0.92
    };
  }

  // 3. Exact or prefix match for casual greetings
  const startsWithGreeting = /^(hi|hello|hey|namaste|vanakkam|namaskaram|greetings|good morning|good afternoon|good evening|how are you|how do you do)/i.test(lower);
  const isGreetingWord = GENERAL_GREETINGS.some(g => {
    if (lower === g) return true;
    const regex = new RegExp(`^${g}[.!?]*$`, 'i');
    return regex.test(lower);
  });

  if ((startsWithGreeting || isGreetingWord) && !VISA_KEYWORDS.some(kw => lower.includes(kw))) {
    return {
      intent: 'GENERAL_CONVERSATION',
      confidence: 0.96
    };
  }

  // Check if it's a casual question like "how are you today", "who created you"
  if ((lower.includes('how are you') || lower.includes('who are you') || lower.includes('what can you do') || lower.includes('what is visai')) &&
    !VISA_KEYWORDS.some(kw => lower.includes(kw))) {
    return {
      intent: 'GENERAL_CONVERSATION',
      confidence: 0.95
    };
  }

  // 4. Check for Visa Compliance query
  const hasVisaKeyword = VISA_KEYWORDS.some(kw => lower.includes(kw));
  if (hasVisaKeyword) {
    return {
      intent: 'VISA_COMPLIANCE',
      confidence: 0.95
    };
  }

  // 5. Default heuristic: If contains questions like "can I", "am I allowed", "what is the rule", assume compliance
  if (/(can i|may i|is it legal|allowed to|rule for|law on|requirement for)/i.test(lower)) {
    return {
      intent: 'VISA_COMPLIANCE',
      confidence: 0.88
    };
  }

  // 6. Otherwise general question
  return {
    intent: 'GENERAL_QUESTION',
    confidence: 0.80
  };
}

module.exports = {
  detectIntent,
  VISA_KEYWORDS
};
