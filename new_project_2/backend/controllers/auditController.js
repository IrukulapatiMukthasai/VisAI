const { isDbConnected, getStore } = require('../config/db');
const Query = require('../models/Query');
const AuditLog = require('../models/AuditLog');

// GET /api/audit
const getAuditSummary = async (req, res) => {
  try {
    let queriesCount = 128;
    let verifiedCount = 104;
    let blockedCount = 17;
    let reviewCount = 7;
    let recentLogs = [];

    if (isDbConnected()) {
      const dbTotal = await Query.countDocuments();
      if (dbTotal > 0) {
        queriesCount = dbTotal;
        verifiedCount = await Query.countDocuments({ status: 'verified' });
        blockedCount = await Query.countDocuments({ status: { $in: ['blocked', 'verification_failed'] } });
        reviewCount = await Query.countDocuments({ status: 'insufficient_evidence' });
      }
      recentLogs = await AuditLog.find().sort({ timestamp: -1 }).limit(20);
    } else {
      const store = getStore();
      // Combine demo base stats with session store queries
      const dynamicTotal = store.queries.length;
      queriesCount = 128 + (dynamicTotal > 3 ? dynamicTotal - 3 : 0);
      const dynamicVerified = store.queries.filter(q => q.status === 'verified').length;
      const dynamicBlocked = store.queries.filter(q => q.status === 'blocked' || q.status === 'verification_failed').length;

      verifiedCount = 104 + (dynamicVerified > 2 ? dynamicVerified - 2 : 0);
      blockedCount = 17 + (dynamicBlocked > 1 ? dynamicBlocked - 1 : 0);
      recentLogs = store.auditLogs.slice(0, 25);
    }

    const verificationRate = ((verifiedCount / queriesCount) * 100).toFixed(1);
    const blockedRate = ((blockedCount / queriesCount) * 100).toFixed(1);
    const reviewRate = ((reviewCount / queriesCount) * 100).toFixed(1);

    return res.json({
      success: true,
      stats: {
        totalQueries: queriesCount,
        verified: verifiedCount,
        blocked: blockedCount,
        reviewRequired: reviewCount,
        verificationRate: `${verificationRate}%`,
        blockedRate: `${blockedRate}%`,
        reviewRate: `${reviewRate}%`,
        averageLatencyMs: 412,
        citationIntegrityScore: 99.8,
        label: "Demo Data"
      },
      agentStages: [
        { stage: "Document Retrieval", avgLatencyMs: 85, successRate: "99.2%" },
        { stage: "Agent 1 Drafter", avgLatencyMs: 140, successRate: "98.5%" },
        { stage: "Agent 2 Verifier", avgLatencyMs: 125, successRate: "100%" },
        { stage: "Citation Verification", avgLatencyMs: 62, successRate: "99.8%" }
      ],
      recentLogs
    });
  } catch (error) {
    console.error('Error fetching audit summary:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve audit summary.' });
  }
};

// GET /api/audit/logs
const getAuditLogs = async (req, res) => {
  try {
    const { queryId, status, stage, limit = 50 } = req.query;

    if (isDbConnected()) {
      let filter = {};
      if (queryId) filter.queryId = queryId;
      if (status && status !== 'all') filter.status = status;
      if (stage && stage !== 'all') filter.stage = stage;

      const logs = await AuditLog.find(filter)
        .sort({ timestamp: -1 })
        .limit(parseInt(limit, 10));

      return res.json({ success: true, count: logs.length, logs });
    } else {
      let logs = [...getStore().auditLogs];
      if (queryId) logs = logs.filter(l => l.queryId === queryId);
      if (status && status !== 'all') logs = logs.filter(l => l.status === status);
      if (stage && stage !== 'all') logs = logs.filter(l => l.stage === stage);

      logs = logs.slice(0, parseInt(limit, 10));
      return res.json({ success: true, count: logs.length, logs });
    }
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve audit logs.' });
  }
};

// GET /api/queries
const getQueries = async (req, res) => {
  try {
    if (isDbConnected()) {
      const queries = await Query.find().sort({ createdAt: -1 }).limit(30);
      return res.json({ success: true, count: queries.length, queries });
    } else {
      const queries = getStore().queries;
      return res.json({ success: true, count: queries.length, queries });
    }
  } catch (error) {
    console.error('Error in getQueries:', error);
    return res.status(500).json({ success: false, error: 'Failed to retrieve queries.' });
  }
};

module.exports = {
  getAuditSummary,
  getAuditLogs,
  getQueries
};

