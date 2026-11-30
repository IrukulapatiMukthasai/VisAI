/**
 * VisAI API End-to-End Test
 * Tests HTTP endpoints for chat, documents, audit, user preferences, and voice commands.
 */

const http = require('http');
const express = require('express');
const path = require('path');
const cors = require('cors');

process.env.ADMIN_EMAILS = 'student@university.edu,admin-test@visai.com';

// Import routes and db
const jwt = require('jsonwebtoken');
const { connectDB } = require('./backend/config/db');
const { getStore } = require('./backend/config/db');
const { JWT_SECRET } = require('./backend/middleware/auth');
const chatRoutes = require('./backend/routes/chat');
const authRoutes = require('./backend/routes/auth');
const documentRoutes = require('./backend/routes/documents');
const auditRoutes = require('./backend/routes/audit');
const healthRoutes = require('./backend/routes/health');
const userRoutes = require('./backend/routes/user');
const conversationRoutes = require('./backend/routes/conversations');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/user', userRoutes);
app.use('/api/conversations', conversationRoutes);

const TEST_PORT = 3005;
let authToken = null;

function makeRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const options = {
      hostname: '127.0.0.1',
      port: TEST_PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runApiTests() {
  console.log('\n--- Starting VisAI API Test Server on port ' + TEST_PORT + ' ---');
  await connectDB();
  const testUser = getStore().users.find(user => user.email === 'student@university.edu');
  authToken = jwt.sign(
    { id: testUser._id, email: testUser.email, role: testUser.role },
    JWT_SECRET
  );

  const server = app.listen(TEST_PORT, async () => {
    console.log('✓ Test Server listening on ' + TEST_PORT);

    let pass = 0;
    let fail = 0;

    function check(cond, msg) {
      if (cond) {
        console.log(`  ✓ [API PASS] ${msg}`);
        pass++;
      } else {
        console.error(`  ✗ [API FAIL] ${msg}`);
        fail++;
      }
    }

    try {
      // 1. Health
      const health = await makeRequest('/api/health');
      check(health.status === 200 && health.body.success, 'GET /api/health returned 200 OK');

      // 2. User Preferences
      const prefs = await makeRequest('/api/user/preferences');
      check(prefs.status === 200 && prefs.body.preferences?.preferredLanguage, 'GET /api/user/preferences returned preferred language');

      const travelDetails = {
        visaType: 'F-1',
        visaValidFrom: '2025-01-01',
        visaValidUntil: '2026-01-01',
        passportType: 'ordinary',
        passportValidUntil: '2030-01-01'
      };
      const saveTravelDetails = await makeRequest('/api/auth/profile/travel-details', 'PUT', travelDetails);
      check(
        saveTravelDetails.status === 200 &&
          saveTravelDetails.body.user?.visaType === travelDetails.visaType &&
          saveTravelDetails.body.user?.passportType === travelDetails.passportType,
        'PUT /api/auth/profile/travel-details saves visa and passport details'
      );

      const invalidTravelDetails = await makeRequest('/api/auth/profile/travel-details', 'PUT', {
        ...travelDetails,
        visaValidFrom: '2027-01-01'
      });
      check(invalidTravelDetails.status === 400, 'Travel details reject a visa end date before its start date');

      const currentUser = await makeRequest('/api/auth/me');
      check(
        currentUser.status === 200 && currentUser.body.user?.visaValidUntil,
        'GET /api/auth/me returns the saved travel details for the signed-in user'
      );

      const standardCannotRegisterAsAdmin = await makeRequest('/api/auth/register', 'POST', {
        name: 'Unauthorized Admin',
        email: 'not-allowlisted@example.com',
        password: 'secure123',
        accountType: 'admin'
      });
      check(standardCannotRegisterAsAdmin.status === 403, 'Registration cannot grant admin access to non-allowlisted emails');

      const allowedAdminRegistration = await makeRequest('/api/auth/register', 'POST', {
        name: 'Allowed Admin',
        email: 'admin-test@visai.com',
        password: 'secure123',
        accountType: 'admin'
      });
      check(
        allowedAdminRegistration.status === 201 &&
          allowedAdminRegistration.body.user?.role === 'compliance_admin',
        'Allowlisted users can register with administrator access'
      );

      const allowedAdminLogin = await makeRequest('/api/auth/login', 'POST', {
        email: 'admin-test@visai.com',
        password: 'secure123',
        accountType: 'admin'
      });
      check(
        allowedAdminLogin.status === 200 &&
          allowedAdminLogin.body.user?.role === 'compliance_admin',
        'Allowlisted accounts can sign in using the administrator option'
      );

      const adminCannotSelectStandard = await makeRequest('/api/auth/login', 'POST', {
        email: 'admin-test@visai.com',
        password: 'secure123',
        accountType: 'user'
      });
      check(adminCannotSelectStandard.status === 403, 'Administrator accounts must select the administrator option');

      const userCannotSelectAdminAtLogin = await makeRequest('/api/auth/login', 'POST', {
        email: 'student@visai.com',
        password: 'demo123',
        accountType: 'admin'
      });
      check(userCannotSelectAdminAtLogin.status === 403, 'Standard accounts cannot sign in using the administrator option');

      // 3. User Language Update
      const langUpdate = await makeRequest('/api/user/language', 'PUT', { language: 'te-IN' });
      check(langUpdate.status === 200 && langUpdate.body.languageName === 'Telugu', 'PUT /api/user/language updated to Telugu');

      // 4. Chat - General Greeting
      const chatGreeting = await makeRequest('/api/chat', 'POST', { question: 'Hello, how are you?' });
      check(chatGreeting.status === 200 && chatGreeting.body.intent === 'GENERAL_CONVERSATION', 'POST /api/chat routed greeting to GENERAL_CONVERSATION');

      // 5. Chat - Voice Command
      const chatVoiceCmd = await makeRequest('/api/chat', 'POST', { question: 'switch language to hindi' });
      check(chatVoiceCmd.status === 200 && chatVoiceCmd.body.intent === 'VOICE_COMMAND' && chatVoiceCmd.body.newLanguage === 'hi-IN', 'POST /api/chat executed voice command switch to hindi');

      // 6. Chat - Visa Compliance Query
      const chatWork = await makeRequest('/api/chat', 'POST', { question: 'Can I work 25 hours this week on my F-1 visa?', language: 'en-IN' });
      console.log('chatWork status:', chatWork.body.status, 'evidence page:', chatWork.body.evidence?.page, 'isBlocked:', chatWork.body.isBlocked);
      check(chatWork.status === 200 && chatWork.body.status === 'verified' && !chatWork.body.isBlocked && (chatWork.body.evidence?.page == 14 || chatWork.body.evidence?.page == 15), 'POST /api/chat verified 25-hour work query with Page 14 citation');

      // 7. Chat - Blocked Prohibited Employment Query
      const chatOffCampus = await makeRequest('/api/chat', 'POST', { question: 'Can I work off campus without authorization if paid cash under the table?' });
      if (!chatOffCampus.body.isBlocked) {
        console.log('DEBUG chatOffCampus:', JSON.stringify(chatOffCampus.body));
      }
      check(chatOffCampus.status === 200 && chatOffCampus.body.isBlocked === true && chatOffCampus.body.evidence === null, 'POST /api/chat fail-safe blocked unauthorized off-campus employment query');

      // 8. Documents
      authToken = null;
      const deniedDocs = await makeRequest('/api/documents');
      check(deniedDocs.status === 401, 'GET /api/documents rejects requests without authentication');
      const deniedAudit = await makeRequest('/api/audit/logs');
      check(deniedAudit.status === 401, 'GET /api/audit/logs rejects requests without authentication');
      process.env.ADMIN_EMAILS = '';
      authToken = jwt.sign(
        { id: testUser._id, email: testUser.email, role: testUser.role },
        JWT_SECRET
      );
      const forbiddenDocs = await makeRequest('/api/documents');
      check(forbiddenDocs.status === 403, 'GET /api/documents rejects authenticated non-admin users');
      process.env.ADMIN_EMAILS = 'student@university.edu,admin-test@visai.com';
      authToken = jwt.sign(
        { id: testUser._id, email: testUser.email, role: testUser.role },
        JWT_SECRET
      );
      const docs = await makeRequest('/api/documents');
      check(docs.status === 200 && docs.body.documents?.length >= 5, `GET /api/documents returned ${docs.body.documents?.length} documents`);

      // 9. Audit Logs
      const audit = await makeRequest('/api/audit/logs');
      check(audit.status === 200 && audit.body.logs?.length > 0, `GET /api/audit/logs returned ${audit.body.logs?.length} audit events`);

      // 10. Conversations
      const convs = await makeRequest('/api/conversations');
      check(convs.status === 200 && Array.isArray(convs.body.conversations), 'GET /api/conversations returned active conversation history');

      console.log(`\n====================================================`);
      console.log(`  API TEST SUMMARY: ${pass} PASSED | ${fail} FAILED`);
      console.log(`====================================================\n`);

      server.close();
      process.exit(fail === 0 ? 0 : 1);
    } catch (err) {
      console.error('API test run error:', err);
      server.close();
      process.exit(1);
    }
  });
}

runApiTests();
