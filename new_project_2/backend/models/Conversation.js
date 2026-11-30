const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  inputType: {
    type: String,
    enum: ['text', 'voice'],
    default: 'text'
  },
  language: {
    type: String,
    default: 'en-IN'
  },
  intent: {
    type: String,
    default: 'VISA_COMPLIANCE'
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  evidence: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  verification: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const ConversationSchema = new mongoose.Schema({
  userId: {
    type: String,
    default: 'student-demo',
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    default: 'New Conversation'
  },
  preferredLanguage: {
    type: String,
    default: 'en-IN'
  },
  messages: [MessageSchema],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Conversation', ConversationSchema);

