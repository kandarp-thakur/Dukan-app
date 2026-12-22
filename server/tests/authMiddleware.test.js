const express = require('express');
require('express-async-errors');
const request = require('supertest');
const app = require('../src/app');
const { authenticate, tenantScope, requireRole } = require('../src/middleware/auth');
const { errorHandler } = require('../src/middleware/errors');
const { setupTestDB } = require('./setupTestDB');

setupTestDB();

const makeApp = () => {
  const testApp = express();
  testApp.get('/api/v1/whoami', authenticate, tenantScope, (req, res) =>
    res.json({
      success: true,
      message: 'OK',
      data: { userId: req.user.id, businessId: req.businessId, role: req.user.role },
    })
  );
  testApp.get('/api/v1/owner-only', authenticate, requireRole('owner'), (req, res) =>
    res.json({ success: true, message: 'OK', data: null })
  );
  testApp.use(errorHandler);
  return testApp;
};

const createAuthContext = async (role) => {
  const ownerEmail = `owner-${Date.now()}-${Math.random()}@test.com`;
  const reg = await request(app).post('/api/v1/auth/register').send({
    businessName: 'Test Biz',
    name: 'Owner User',
    email: ownerEmail,
    password: 'secret123',
  });
  if (role === 'owner') {
    return {
      userId: reg.body.data.user.id,
      businessId: reg.body.data.business.id,
      token: reg.body.data.accessToken,
    };
  }
  const staffEmail = `staff-${Date.now()}-${Math.random()}@test.com`;
  const created = await request(app)
    .post('/api/v1/users')
    .set('Authorization', `Bearer ${reg.body.data.accessToken}`)
    .send({ name: 'Staff User', email: staffEmail, password: 'secret123', role: 'staff' });
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: staffEmail, password: 'secret123' });
  return {
    userId: created.body.data.user.id,
    businessId: reg.body.data.business.id,
    token: login.body.data.accessToken,
  };
};

describe('authenticate', () => {
  it('returns 401 without authorization header', async () => {
    const res = await request(makeApp()).get('/api/v1/whoami');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 with a garbage token', async () => {
    const res = await request(makeApp())
      .get('/api/v1/whoami')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  it('sets req.user and req.businessId for a valid token', async () => {
    const ctx = await createAuthContext('owner');
    const res = await request(makeApp())
      .get('/api/v1/whoami')
      .set('Authorization', `Bearer ${ctx.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.userId).toBe(ctx.userId);
    expect(res.body.data.businessId).toBe(ctx.businessId);
    expect(res.body.data.role).toBe('owner');
  });
});

describe('requireRole', () => {
  it('returns 403 for staff on owner-only route', async () => {
    const staff = await createAuthContext('staff');
    const res = await request(makeApp())
      .get('/api/v1/owner-only')
      .set('Authorization', `Bearer ${staff.token}`);
    expect(res.status).toBe(403);
  });

  it('returns 200 for owner on owner-only route', async () => {
    const owner = await createAuthContext('owner');
    const res = await request(makeApp())
      .get('/api/v1/owner-only')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(res.status).toBe(200);
  });
});
