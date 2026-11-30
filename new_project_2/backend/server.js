const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const { requireAuth, requireAdmin } = require('./middleware/auth');

// Route handlers
const chatRoutes = require('./routes/chat');
const documentRoutes = require('./routes/documents');
const auditRoutes = require('./routes/audit');
const healthRoutes = require('./routes/health');
const userRoutes = require('./routes/user');
const authRoutes = require('./routes/auth');
const conversationRoutes = require('./routes/conversations');
const visaTypesRoutes = require('./routes/visaTypes');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Database connection (Atlas/Local with automatic fallback to in-memory)
connectDB();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets
const frontendPath = path.join(__dirname, '../frontend');
app.use(express.static(frontendPath));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/user', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/visa-types', visaTypesRoutes);

// Compatibility route for /api/queries as requested in specification
app.get('/api/queries', requireAuth, requireAdmin, require('./controllers/auditController').getQueries);

// Default landing route: send users to login unless they explicitly visit the home page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});
app.get('/login', (req, res) => {
  res.sendFile(path.join(frontendPath, 'login.html'));
});
app.get('/home', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Fallback for HTML5 multi-page navigation
app.get('/assistant', (req, res) => {
  res.sendFile(path.join(frontendPath, 'assistant.html'));
});
app.get('/evidence', (req, res) => {
  res.sendFile(path.join(frontendPath, 'evidence.html'));
});
app.get('/audit', (req, res) => {
  res.sendFile(path.join(frontendPath, 'audit.html'));
});
app.get('/security', (req, res) => {
  res.sendFile(path.join(frontendPath, 'security.html'));
});
app.get('/about', (req, res) => {
  res.sendFile(path.join(frontendPath, 'about.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(frontendPath, 'register.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.stack);
  res.status(500).json({
    success: false,
    error: 'A server compliance verification error occurred.'
  });
});

const server = app.listen(PORT, () => {
  console.log('\n======================================================');
  console.log(' 🛡️ VISAI — AGENTIC VISA COMPLIANCE ENGINE');
  console.log(' "Verify Before You Trust."');
  console.log('======================================================');
  console.log(` ✓ Server active on: http://localhost:${PORT}`);
  console.log(` ✓ Healthcheck:      http://localhost:${PORT}/api/health`);
  console.log(` ✓ AI Assistant:    http://localhost:${PORT}/assistant.html`);
  console.log(` ✓ Live Audit:       http://localhost:${PORT}/audit.html`);
  console.log(` ✓ Evidence Library: http://localhost:${PORT}/evidence.html`);
  console.log('======================================================\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\x1b[31m[VisAI Server Notice]\x1b[0m Port ${PORT} is currently in use.`);
    console.error(`\x1b[33m[Fix]\x1b[0m Another VisAI server process is already running.`);
    console.error(`To stop it and restart, run in PowerShell:`);
    console.error(`  Stop-Process -Id (Get-NetTCPConnection -LocalPort ${PORT}).OwningProcess -Force\n`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
  }
});

