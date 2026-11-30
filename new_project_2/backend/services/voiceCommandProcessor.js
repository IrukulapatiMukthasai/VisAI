/**
 * Voice Command Processor for VisAI
 * Handles spoken and typed commands for language switching, speech synthesis control, and UI actions.
 */

const LANGUAGE_CODE_MAP = {
  'telugu': 'te-IN',
  'hindi': 'hi-IN',
  'tamil': 'ta-IN',
  'kannada': 'kn-IN',
  'malayalam': 'ml-IN',
  'english': 'en-IN'
};

const LANGUAGE_NAMES = {
  'te-IN': 'Telugu',
  'hi-IN': 'Hindi',
  'ta-IN': 'Tamil',
  'kn-IN': 'Kannada',
  'ml-IN': 'Malayalam',
  'en-IN': 'English'
};

/**
 * Process a voice command
 * @param {string} text - Command text
 * @returns {object} Action descriptor
 */
function processVoiceCommand(text) {
  const lower = (text || '').toLowerCase().trim();

  // 1. Language change commands
  const langMatch = lower.match(/(?:change|switch|set)\s+(?:language|lang)\s+to\s+([a-zA-Z]+)/i) ||
    lower.match(/(?:speak|talk)\s+in\s+([a-zA-Z]+)/i);

  if (langMatch && langMatch[1]) {
    const target = langMatch[1].toLowerCase();
    const code = LANGUAGE_CODE_MAP[target];
    if (code) {
      const name = LANGUAGE_NAMES[code];
      const acknowledgments = {
        'te-IN': 'భాషను తెలుగుగా మార్చడం జరిగింది. నేను ఇప్పుడు తెలుగులో స్పందిస్తాను.',
        'hi-IN': 'भाषा को हिन्दी में बदल दिया गया है। मैं अब हिन्दी में उत्तर दूंगा।',
        'ta-IN': 'மொழி தமிழுக்கு மாற்றப்பட்டது. நான் இப்போது தமிழில் பதிலளிப்பேன்.',
        'kn-IN': 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ. ನಾನು ಈಗ ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸುತ್ತೇನೆ.',
        'ml-IN': 'ഭാഷ മലയാളത്തിലേക്ക് മാറ്റി. ഞാൻ ഇനി മലയാളത്തിൽ സംസാരിക്കും.',
        'en-IN': 'Language switched to English. I will now respond in English.'
      };

      return {
        action: 'CHANGE_LANGUAGE',
        languageCode: code,
        languageName: name,
        response: acknowledgments[code],
        speak: true
      };
    }
  }

  // 2. Mute / Disable voice
  if (/(?:mute|silence|turn off|disable)\s+(?:voice|speech|audio)/i.test(lower)) {
    return {
      action: 'DISABLE_VOICE',
      response: 'Voice output has been muted. Responses will appear as text only.',
      speak: false
    };
  }

  // 3. Unmute / Enable voice
  if (/(?:unmute|enable|turn on)\s+(?:voice|speech|audio)/i.test(lower)) {
    return {
      action: 'ENABLE_VOICE',
      response: 'Voice output has been unmuted. I will now speak out responses.',
      speak: true
    };
  }

  // 4. Stop speaking
  if (/(?:stop|pause)\s+(?:speaking|talking|reading)/i.test(lower) || lower === 'stop') {
    return {
      action: 'STOP_SPEAKING',
      response: 'Speech paused.',
      speak: false
    };
  }

  // 5. Repeat
  if (/(?:repeat|read again|speak again|say that again)/i.test(lower)) {
    return {
      action: 'REPEAT_LAST',
      response: 'Repeating the last response.',
      speak: true
    };
  }

  // 6. New Chat
  if (/(?:start\s+a?\s*new\s+chat|new\s+conversation|new\s+chat)/i.test(lower)) {
    return {
      action: 'NEW_CHAT',
      response: 'Starting a new conversation.',
      speak: true
    };
  }

  // 7. Clear Chat
  if (/(?:clear\s+(?:the\s+)?chat|clear\s+conversation|clear\s+history)/i.test(lower)) {
    return {
      action: 'CLEAR_CHAT',
      response: 'Chat history cleared.',
      speak: true
    };
  }

  return {
    action: 'UNKNOWN_COMMAND',
    response: 'Command not recognized. You can say "switch language to Telugu", "mute voice", or ask a visa question.',
    speak: true
  };
}

module.exports = {
  processVoiceCommand,
  LANGUAGE_CODE_MAP,
  LANGUAGE_NAMES
};

