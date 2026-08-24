import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';

let mongoServer;
let studentToken;
let adminToken;
let studentUser;
let adminUser;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // Seed student and admin for contract testing
  const studentRes = await request(app).post('/api/auth/register').send({
    name: 'Contract Student',
    email: 'contract_student@example.com',
    password: 'password123',
    role: 'student'
  });
  studentToken = studentRes.body.accessToken;
  studentUser = studentRes.body.user;

  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Contract Admin',
    email: 'contract_admin@example.com',
    password: 'password123',
    role: 'admin'
  });
  adminToken = adminRes.body.accessToken;
  adminUser = adminRes.body.user;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('REST API Contract & Authorization Boundary Tests', () => {
  describe('Public & Health Endpoints', () => {
    it('GET /healthz/liveness returns 200 with uptime', async () => {
      const res = await request(app).get('/healthz/liveness');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('alive');
    });

    it('GET /healthz/readiness returns 200 when DB is connected', async () => {
      const res = await request(app).get('/healthz/readiness');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ready');
    });

    it('GET /api/health returns 200 with service metadata', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('Authentication & Protected Routes Contract', () => {
    it('POST /api/explanations rejects unauthenticated request with 401', async () => {
      const res = await request(app).post('/api/explanations').send({ title: 'Unauthed' });
      expect(res.status).toBe(401);
    });

    it('POST /api/explanations creates explanation with Bearer token (201)', async () => {
      const res = await request(app)
        .post('/api/explanations')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          title: 'Contract Tested Lesson',
          content: 'Deep architectural overview'
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Contract Tested Lesson');
    });

    it('GET /api/explanations returns paginated collection (200)', async () => {
      const res = await request(app).get('/api/explanations');
      expect(res.status).toBe(200);
      expect(res.body.explanations).toBeDefined();
      expect(Array.isArray(res.body.explanations)).toBe(true);
    });

    it('GET /api/posts/feed returns feed list (200)', async () => {
      const res = await request(app).get('/api/posts/feed');
      expect(res.status).toBe(200);
      expect(res.body.posts).toBeDefined();
    });

    it('POST /api/posts publishes post with Bearer token (201)', async () => {
      const res = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          content: 'Contract verified feed post',
          topic: 'General'
        });

      expect(res.status).toBe(201);
      expect(res.body.content).toBe('Contract verified feed post');
    });

    it('GET /api/analytics/export-gdpr exports personal data package (200)', async () => {
      const res = await request(app)
        .get('/api/analytics/export-gdpr')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.exportDate).toBeDefined();
      expect(res.body.profile).toBeDefined();
    });
  });

  describe('Role-Based Access Control (Admin Boundary)', () => {
    it('GET /api/admin/moderation-queue rejects non-admin student token with 403', async () => {
      const res = await request(app)
        .get('/api/admin/moderation-queue')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
    });

    it('GET /api/admin/moderation-queue permits admin token with 200', async () => {
      const res = await request(app)
        .get('/api/admin/moderation-queue')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});
