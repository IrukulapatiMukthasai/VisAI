const express = require('express');
const router = express.Router();
const multer = require('multer');
const { getDocuments, getDocumentById, uploadDocument, processPdfUpload } = require('../controllers/documentController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth, requireAdmin);

// Multer memory storage configuration for direct buffer ingestion
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

// GET /api/documents
router.get('/', getDocuments);

// GET /api/documents/:id
router.get('/:id', getDocumentById);

// POST /api/documents
// POST /api/documents (JSON metadata)
router.post('/', uploadDocument);

// POST /api/documents/upload (PDF multipart file upload)
router.post('/upload', upload.single('file'), processPdfUpload);

module.exports = router;

