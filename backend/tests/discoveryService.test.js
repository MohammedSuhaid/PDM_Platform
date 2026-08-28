import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import * as discoveryService from '../src/services/discoveryService.js';
import { generateTokens } from '../src/services/authService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Raisa Features Verification: Discovery & Matching Engine (F14 & F15)', () => {
  let seeker, tutorPythonHigh, tutorPythonLow, tutorGuitar, seekerToken;

  beforeEach(async () => {
    await User.deleteMany({});

    seeker = await User.create({
      name: 'Seeker Sam',
      email: 'seeker@test.com',
      password: 'password123',
      role: 'student',
      skillsLearn: ['Python'],
      availability: [{ day: 1, start: 540, end: 660 }] // Mon 9am-11am
    });

    tutorPythonHigh = await User.create({
      name: 'Dr. Py Pro',
      email: 'pypro@test.com',
      password: 'password123',
      role: 'tutor',
      skillsTeach: ['Python'],
      reputation: { elo: 1800, ratingCount: 15 },
      availability: [{ day: 1, start: 540, end: 660 }], // Full overlap
      isAcceptingSessions: true
    });

    tutorPythonLow = await User.create({
      name: 'Novice Nick',
      email: 'nick@test.com',
      password: 'password123',
      role: 'tutor',
      skillsTeach: ['Python'],
      reputation: { elo: 1000, ratingCount: 2 },
      availability: [{ day: 2, start: 540, end: 660 }], // Different day, no overlap
      isAcceptingSessions: false
    });

    tutorGuitar = await User.create({
      name: 'Guitar Guy',
      email: 'guitar@test.com',
      password: 'password123',
      role: 'tutor',
      skillsTeach: ['Acoustic Guitar'],
      reputation: { elo: 1500, ratingCount: 10 },
      isAcceptingSessions: true
    });

    seekerToken = generateTokens(seeker).accessToken;
  });

  describe('Discovery Service Layer (F14 & F15)', () => {
    it('generates ranked discovery feed matching seeker learn skills', async () => {
      const feed = await discoveryService.getDiscoveryFeed(seeker._id);

      expect(feed).toBeDefined();
      expect(feed.results.length).toBeGreaterThanOrEqual(2);

      // Dr. Py Pro must rank higher than Novice Nick due to high elo and full availability overlap
      expect(feed.results[0].name).toBe('Dr. Py Pro');
      expect(feed.results[0].matchedSkill).toBe('Python');
      expect(feed.results[0].score).toBeGreaterThan(feed.results[1].score);
      expect(feed.results[0].isAcceptingSessions).toBe(true);

      // Verify second result
      expect(feed.results[1].name).toBe('Novice Nick');
      expect(feed.results[1].isAcceptingSessions).toBe(false);
    });

    it('supports pagination options (page and pageSize)', async () => {
      const page1 = await discoveryService.getDiscoveryFeed(seeker._id, { page: 1, pageSize: 1 });
      expect(page1.results.length).toBe(1);
      expect(page1.page).toBe(1);
      expect(page1.pageSize).toBe(1);
      expect(page1.total).toBeGreaterThanOrEqual(2);

      const page2 = await discoveryService.getDiscoveryFeed(seeker._id, { page: 2, pageSize: 1 });
      expect(page2.results.length).toBe(1);
      expect(page2.page).toBe(2);
      expect(page2.results[0].name).not.toBe(page1.results[0].name);
    });

    it('gracefully handles seekers with empty learning skills list', async () => {
      const noSkillSeeker = await User.create({
        name: 'Empty Seeker',
        email: 'empty@test.com',
        password: 'password123',
        role: 'student'
      });

      const feed = await discoveryService.getDiscoveryFeed(noSkillSeeker._id);
      expect(feed).toBeDefined();
      expect(Array.isArray(feed.results)).toBe(true);
    });
  });

  describe('Discovery HTTP API Route (GET /api/discovery/feed)', () => {
    it('returns HTTP 200 with ranked results and status codes', async () => {
      const res = await request(app)
        .get('/api/discovery/feed')
        .set('Authorization', `Bearer ${seekerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.results).toBeDefined();
      expect(res.body.total).toBeGreaterThanOrEqual(2);
      expect(res.body.results[0].matchedSkill).toBe('Python');
      expect(res.body.results[0].breakdown).toBeDefined();
    });

    it('rejects unauthenticated requests with HTTP 401', async () => {
      const res = await request(app).get('/api/discovery/feed');
      expect(res.status).toBe(401);
    });
  });
});
