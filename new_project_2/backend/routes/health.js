const express = require('express');
const router = express.Router();
const { isDbConnected } = require('../config/db');

// GET /api/health
router.get('/', (req, res) => {
  res.json({
    success: true,
    status: 'online',
    service: 'VisAI — Agentic Visa Compliance Engine',
    version: '2.4.0',
    database: isDbConnected() ? 'connected (MongoDB Atlas/Local)' : 'in-memory demo store (resilient mode)',
    dualAgentPipeline: {
      agent1_drafter: 'active',
      agent2_verifier: 'active',
      audit_stream: 'enabled'
    },
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

