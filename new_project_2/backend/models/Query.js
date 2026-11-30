const mongoose = require('mongoose');

const QuerySchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['verified', 'blocked', 'insufficient_evidence', 'verification_failed', 'error'],
    default: 'verified'
  },
  response: {
    type: String,
    required: true
  },
  evidence: {
    documentName: String,
    page: Number,
    sourceType: String,
    passage: String
  },
  agent1Draft: {
    type: String
  },
  agent2Notes: {
    type: String
  },
  confidenceScore: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.95
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Query', QuerySchema);

