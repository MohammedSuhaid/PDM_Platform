import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as tutoringService from '../src/services/tutoringService.js';
import * as authService from '../src/services/authService.js';
import * as userService from '../src/services/userService.js';
import TutoringSession from '../src/models/TutoringSession.js';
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
  await TutoringSession.deleteMany({});
  await User.deleteMany({});
});

describe('tutoringService', () => {
  it('finds tutoring matches based on skill tags and Elo score', async () => {
    const learner = await authService.registerUser({ name: 'Learner', email: 'l@ex.com', password: 'password123' });
    const tutor = await authService.registerUser({ name: 'Tutor', email: 't@ex.com', password: 'password123', role: 'tutor' });

    await userService.updateUserProfile(tutor.user._id, { skillsTeach: ['React'] });
    await userService.updateUserProfile(learner.user._id, { skillsLearn: ['React'] });

    const matches = await tutoringService.findMatches(learner.user._id, 'React');
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].tutor.name).toBe('Tutor');
  });

  it('completes tutoring session and executes token transfer', async () => {
    const learner = await authService.registerUser({ name: 'Learner', email: 'l2@ex.com', password: 'password123' });
    const tutor = await authService.registerUser({ name: 'Tutor', email: 't2@ex.com', password: 'password123', role: 'tutor' });

    const session = await tutoringService.requestSession(learner.user._id, {
      tutorId: tutor.user._id,
      skill: 'React',
      scheduledTime: new Date()
    });

    const completed = await tutoringService.updateSessionStatus(session._id, tutor.user._id, 'completed');
    expect(completed.status).toBe('completed');
    expect(completed.skillPointsTransferred).toBe(20);
  });
});
