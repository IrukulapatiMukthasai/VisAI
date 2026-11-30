const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  source: {
    type: String,
    required: true
  },
  pages: {
    type: Number,
    required: true,
    min: 1
  },
  status: {
    type: String,
    enum: ['indexed', 'indexing', 'failed'],
    default: 'indexed'
  },
  category: {
    type: String,
    default: 'Official Document'
  },
  hash: {
    type: String,
    required: false
  },
  summary: {
    type: String,
    required: false
  },
  citationsCount: {
    type: Number,
    default: 0
  },
  version: {
    type: String,
    default: '2024.1'
  },
  effectiveDate: {
    type: Date,
    default: Date.now
  },
  expirationDate: {
    type: Date,
    default: null
  },
  chunkCount: {
    type: Number,
    default: 0
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Document', DocumentSchema);

