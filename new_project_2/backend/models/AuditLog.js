const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema({
  queryId: {
    type: String,
    required: true
  },
  stage: {
    type: String,
    enum: [
      'query_intake',
      'retrieval',
      'agent_1_draft',
      'agent_2_verification',
      'citation_check',
      'release',
      'blocked'
    ],
    required: true
  },
  status: {
    type: String,
    enum: ['passed', 'failed', 'warning', 'info', 'success'],
    default: 'info'
  },
  message: {
    type: String,
    required: true
  },
  details: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('AuditLog', AuditLogSchema);

