const express = require('express');
const router = express.Router();
const { getAuditSummary, getAuditLogs, getQueries } = require('../controllers/auditController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth, requireAdmin);

// GET /api/audit
router.get('/', getAuditSummary);

// GET /api/audit/logs
router.get('/logs', getAuditLogs);

// GET /api/queries
router.get('/queries', getQueries);

module.exports = router;

