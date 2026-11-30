const mongoose = require('mongoose');

const ChunkSchema = new mongoose.Schema({
  documentId: {
    type: String,
    required: true,
    index: true
  },
  documentName: {
    type: String,
    required: true,
    trim: true
  },
  pageNumber: {
    type: Number,
    required: true,
    min: 1
  },
  text: {
    type: String,
    required: true
  },
  source: {
    type: String,
    default: 'Official Government / Regulatory Authority'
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
  embedding: {
    type: [Number],
    default: []
  },
  indexedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Chunk', ChunkSchema);

