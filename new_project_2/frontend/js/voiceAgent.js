/**
 * VisAI Voice Agent Engine
 * Leverages native browser Web Speech API (SpeechRecognition & SpeechSynthesis)
 * Supports real-time multilingual transcription, speech synthesis, and voice commands.
 */

class VisAIVoiceAgent {
  constructor() {
    this.recognition = null;
    this.synthesis = window.speechSynthesis || null;
    this.isListening = false;
    this.isSpeakingNow = false;
    this.currentLanguage = localStorage.getItem('visai_language') || 'en-IN';
    this.voiceSpeed = 1.0;
    this.autoSpeak = true;
    this.voices = [];

    this.initRecognition();
    this.initSynthesis();
  }

  initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('[VisAI Voice] Web SpeechRecognition API is not supported in this browser.');
      return;
    }

    try {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
      this.recognition.lang = this.currentLanguage;
    } catch (e) {
      console.error('[VisAI Voice] SpeechRecognition init failed:', e);
    }
  }

  initSynthesis() {
    if (!this.synthesis) return;

    const loadVoices = () => {
      this.voices = this.synthesis.getVoices() || [];
    };

    loadVoices();
    if (this.synthesis.onvoiceschanged !== undefined) {
      this.synthesis.onvoiceschanged = loadVoices;
    }
  }

  isSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  setLanguage(langCode) {
    this.currentLanguage = langCode;
    localStorage.setItem('visai_language', langCode);
    if (this.recognition) {
      this.recognition.lang = langCode;
    }
  }

  getLanguage() {
    return this.currentLanguage;
  }

  /**
   * Starts listening for user voice input
   */
  startListening(callbacks = {}) {
    if (!this.recognition) {
      if (callbacks.onError) callbacks.onError('Speech recognition not supported in this browser.');
      return;
    }

    // Stop speaking if currently active (Speech Interruption)
    this.stopSpeaking();

    try {
      this.recognition.lang = this.currentLanguage;
      this.isListening = true;

      this.recognition.onstart = () => {
        this.isListening = true;
        if (callbacks.onStart) callbacks.onStart();
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        if (callbacks.onResult) {
          callbacks.onResult({
            interim: interimTranscript,
            final: finalTranscript
          });
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        console.warn('[VisAI Voice] Recognition error:', event.error);
        if (callbacks.onError) callbacks.onError(event.error);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (callbacks.onEnd) callbacks.onEnd();
      };

      this.recognition.start();
    } catch (err) {
      this.isListening = false;
      console.warn('[VisAI Voice] Start failed:', err.message);
      if (callbacks.onError) callbacks.onError(err.message);
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // Ignored
      }
    }
    this.isListening = false;
  }

  /**
   * Speaks text using browser SpeechSynthesis with language matching
   */
  speak(text, langCode = null, callbacks = {}) {
    if (!this.synthesis) {
      if (callbacks.onEnd) callbacks.onEnd();
      return;
    }

    // Stop any existing speech
    this.stopSpeaking();

    if (!text || !text.trim()) {
      if (callbacks.onEnd) callbacks.onEnd();
      return;
    }

    const targetLang = langCode || this.currentLanguage;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    utterance.rate = this.voiceSpeed;
    utterance.pitch = 1.0;

    // Pick best matching voice
    if (this.voices.length > 0) {
      const prefix = targetLang.split('-')[0].toLowerCase();
      const matchedVoice = this.voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(targetLang.toLowerCase())) ||
        this.voices.find(v => v.lang.toLowerCase().startsWith(prefix));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onstart = () => {
      this.isSpeakingNow = true;
      if (callbacks.onStart) callbacks.onStart();
    };

    utterance.onend = () => {
      this.isSpeakingNow = false;
      if (callbacks.onEnd) callbacks.onEnd();
    };

    utterance.onerror = (event) => {
      this.isSpeakingNow = false;
      console.warn('[VisAI Voice] Utterance error:', event.error);
      if (callbacks.onEnd) callbacks.onEnd();
    };

    try {
      this.synthesis.speak(utterance);
    } catch (e) {
      this.isSpeakingNow = false;
      console.warn('[VisAI Voice] speak() threw:', e.message);
    }
  }

  stopSpeaking() {
    if (this.synthesis) {
      try {
        this.synthesis.cancel();
      } catch (e) { }
    }
    this.isSpeakingNow = false;
  }

  isSpeaking() {
    return this.isSpeakingNow || (this.synthesis && this.synthesis.speaking);
  }
}

// Attach globally
window.VisAIVoice = new VisAIVoiceAgent();

