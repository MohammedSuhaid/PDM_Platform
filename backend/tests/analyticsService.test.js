import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as analyticsService from '../src/services/analyticsService.js';
import * as authService from '../src/services/authService.js';
import * as explanationService from '../src/services/explanationService.js';
import * as postService from '../src/services/postService.js';
import User from '../src/models/User.js';
import Explanation from '../src/models/Explanation.js';
import Post from '../src/models/Post.js';

let mongoServer;

beforeAll(async () => {
  try {
    mongoServer = await MongoMemoryServer.create();
  } catch (e) {
    await new Promise(r => setTimeout(r, 600));
    mongoServer = await MongoMemoryServer.create();
  }
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
  await Explanation.deleteMany({});
  await Post.deleteMany({});
});

describe('analyticsService Comprehensive Unit & Integration Tests (F25 → F27)', () => {
  it('retrieves accurate learner telemetry metrics', async () => {
    const user = await authService.registerUser({
      name: 'Analytics Learner',
      email: 'analytics@example.com',
      password: 'password123'
    });

    await explanationService.createExplanation(user.user._id, {
      title: 'Metrics Lesson',
      content: 'Sample content for telemetry testing'
    });

    const metrics = await analyticsService.getLearnerMetrics(user.user._id);
    expect(metrics).toBeDefined();
    expect(metrics.authoredExplanationsCount).toBe(1);
    expect(metrics.reputation.elo).toBe(1200);
  });

  it('exports compliant GDPR personal data package containing all entities (F27 / BUG-003)', async () => {
    const user = await authService.registerUser({
      name: 'GDPR Candidate',
      email: 'gdpr@example.com',
      password: 'password123'
    });

    await explanationService.createExplanation(user.user._id, {
      title: 'GDPR Lesson',
      content: 'Personal explanation'
    });

    await postService.createPost(user.user._id, {
      content: 'My timeline entry',
      topic: 'General'
    });

    const gdprPackage = await analyticsService.exportGDPRData(user.user._id);

    expect(gdprPackage.exportedAt).toBeDefined();
    expect(gdprPackage.exportDate).toBeDefined();
    expect(gdprPackage.user.email).toBe('gdpr@example.com');
    expect(gdprPackage.profile.email).toBe('gdpr@example.com');
    expect(gdprPackage.explanations).toHaveLength(1);
    expect(gdprPackage.posts).toHaveLength(1);
    expect(gdprPackage.tutoringSessions).toBeDefined();
    expect(gdprPackage.tokenTransactions).toBeDefined();
  });
});
