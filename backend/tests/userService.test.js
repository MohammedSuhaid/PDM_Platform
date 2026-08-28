import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as userService from '../src/services/userService.js';
import * as authService from '../src/services/authService.js';
import User from '../src/models/User.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
});

describe('userService', () => {
  it('updates profile and skills successfully', async () => {
    const auth = await authService.registerUser({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'password123'
    });

    const updated = await userService.updateUserProfile(auth.user._id, {
      bio: 'Full stack developer',
      skillsTeach: ['React', 'Node.js'],
      skillsLearn: ['Python']
    });

    expect(updated.bio).toBe('Full stack developer');
    expect(updated.skillsTeach).toContain('React');
    expect(updated.skillsLearn).toContain('Python');
  });

  it('returns profile with detailed sessionStats and explanationStats star distributions', async () => {
    const user = await authService.registerUser({
      name: 'Stats User',
      email: 'stats@example.com',
      password: 'password123',
      role: 'tutor'
    });
    const peer = await authService.registerUser({
      name: 'Peer User',
      email: 'peer_stats@example.com',
      password: 'password123'
    });

    // Create completed tutoring session
    const TutoringSession = (await import('../src/models/TutoringSession.js')).default;
    await TutoringSession.create({
      tutor: user.user._id,
      learner: peer.user._id,
      skill: 'TypeScript',
      scheduledTime: new Date(),
      status: 'completed',
      feedback: { tutorRating: 5, learnerRating: 4 }
    });

    // Create explanation with rating
    const Explanation = (await import('../src/models/Explanation.js')).default;
    const Rating = (await import('../src/models/Rating.js')).default;
    const expl = await Explanation.create({
      title: 'Stats Lesson',
      content: 'Deep explanation',
      author: user.user._id,
      isApproved: true
    });
    await Rating.create({
      explanation: expl._id,
      user: peer.user._id,
      overallScore: 5
    });

    const profile = await userService.getUserProfile(user.user._id);
    expect(profile.sessionStats).toBeDefined();
    expect(profile.sessionStats.totalCompleted).toBe(1);
    expect(profile.sessionStats.starDistribution[5]).toBe(1);
    expect(profile.sessionStats.starDistribution[4]).toBe(0);

    expect(profile.explanationStats).toBeDefined();
    expect(profile.explanationStats.totalPublished).toBe(1);
    expect(profile.explanationStats.starDistribution[5]).toBe(1);
  });
});
