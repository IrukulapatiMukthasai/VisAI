const assert = require('assert');
const jwt = require('jsonwebtoken');
const User = require('./backend/models/User');
const { getStore } = require('./backend/config/db');
const { JWT_SECRET, requireAuth, requireAdmin, getEffectiveRole } = require('./backend/middleware/auth');

assert(User.schema.paths.passwordHash, 'User schema should include passwordHash for secure auth');

async function testInMemoryAuthentication() {
  const user = getStore().users[0];
  const token = jwt.sign(
    { id: user._id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET
  );
  const req = { headers: { authorization: `Bearer ${token}` } };
  let nextCalled = false;
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  await requireAuth(req, res, () => {
    nextCalled = true;
  });

  assert(nextCalled, 'In-memory users should pass the protected-route auth check');
  assert.strictEqual(req.user.email, user.email);
  assert.strictEqual(res.statusCode, null, 'Valid in-memory sessions should not be rejected');
}

async function testAdministratorRoleChecks() {
  process.env.ADMIN_EMAILS = 'admin@example.com';
  assert.strictEqual(
    getEffectiveRole({ email: 'admin@example.com', role: 'student' }),
    'compliance_admin',
    'Allowlisted users should receive the administrator role'
  );
  assert.strictEqual(
    getEffectiveRole({ email: 'user@example.com', role: 'student' }),
    'student',
    'Non-allowlisted users should retain their existing role'
  );

  const req = { user: { role: 'student' } };
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  let nextCalled = false;

  requireAdmin(req, res, () => {
    nextCalled = true;
  });

  assert.strictEqual(res.statusCode, 403, 'Standard users should receive a forbidden response');
  assert.strictEqual(nextCalled, false, 'Standard users should not reach administrator handlers');
}

Promise.all([testInMemoryAuthentication(), testAdministratorRoleChecks()])
  .then(() => console.log('Auth schema and in-memory session checks passed'))
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
