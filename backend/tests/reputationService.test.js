import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as reputationService from '../src/services/reputationService.js';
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

describe('reputationService & tutoring session rating', () => {
  it('updates Elo score and awards badges when thresholds are met', async () => {
    const user = await authService.registerUser({
      name: 'Dr. Turing',
      email: 'turing@ex.com',
      password: 'password123',
      role: 'tutor'
    });

    const rep1 = await reputationService.updateEloScore(user.user._id, 250);
    expect(rep1.elo).toBe(1450);
    expect(rep1.badges).toContain('Master Explainer');

    const rep2 = await reputationService.updateEloScore(user.user._id, 60);
    expect(rep2.elo).toBe(1510);
    expect(rep2.badges).toContain('Top Peer Tutor');
  });

  it('processes post-session rating, updates feedback and target Elo', async () => {
    const student = await authService.registerUser({
      name: 'Alice Learner',
      email: 'alice@ex.com',
      password: 'password123',
      role: 'student'
    });
    const tutor = await authService.registerUser({
      name: 'Bob Tutor',
      email: 'bob@ex.com',
      password: 'password123',
      role: 'tutor'
    });

    const session = await tutoringService.requestSession(student.user._id, {
      tutorId: tutor.user._id,
      studentId: student.user._id,
      skill: 'Algorithms',
      status: 'pending'
    });

    expect(session.status).toBe('pending');
    expect(session.tutor.toString()).toBe(tutor.user._id.toString());
    expect(session.learner.toString()).toBe(student.user._id.toString());

    // Student rates Tutor
    const result = await reputationService.processSessionRating(
      session._id,
      student.user._id,
      tutor.user._id,
      {
        rating: 5,
        rubricScores: { clarity: 5, depth: 5, structure: 5 },
        comments: 'Outstanding algorithms mentor!'
      }
    );

    expect(result.score).toBe(5);
    expect(result.feedback.tutorRating).toBe(5);
    expect(result.feedback.comments).toBe('Outstanding algorithms mentor!');
    expect(result.reputation.elo).toBeGreaterThan(1200);

    const updatedTutor = await User.findById(tutor.user._id);
    expect(updatedTutor.reputation.elo).toBe(1230); // (5 - 3) * 15 = +30
    expect(updatedTutor.tokenBalance).toBe(110); // Initial 100 + (5 - 3) * 5 = 110 tokens
  });

  it('deducts token points from target user upon poor session rating (1-star)', async () => {
    const student = await authService.registerUser({
      name: 'Rater Learner',
      email: 'rater_l@ex.com',
      password: 'password123',
      role: 'student'
    });
    const tutor = await authService.registerUser({
      name: 'Poor Tutor',
      email: 'poor_t@ex.com',
      password: 'password123',
      role: 'tutor'
    });

    const session = await tutoringService.requestSession(student.user._id, {
      tutorId: tutor.user._id,
      studentId: student.user._id,
      skill: 'Data Structures'
    });

    await reputationService.processSessionRating(
      session._id,
      student.user._id,
      tutor.user._id,
      {
        rating: 1,
        rubricScores: { clarity: 1, depth: 1, structure: 1 },
        comments: 'Tutor did not show up on time.'
      }
    );

    const updatedTutor = await User.findById(tutor.user._id);
    expect(updatedTutor.tokenBalance).toBe(90); // Initial 100 - (3 - 1) * 5 = 90 tokens
  });

  it('supports user discovery filtered by target role and skill', async () => {
    await authService.registerUser({
      name: 'Mentor Ada',
      email: 'ada@ex.com',
      password: 'password123',
      role: 'tutor'
    });
    const mentor = await User.findOne({ email: 'ada@ex.com' });
    await userService.updateUserProfile(mentor._id, { skillsTeach: ['Machine Learning', 'Python'] });

    await authService.registerUser({
      name: 'Student Charles',
      email: 'charles@ex.com',
      password: 'password123',
      role: 'student'
    });

    // Discovery query for tutors
    const tutors = await userService.getDiscoveryUsers({ role: 'tutor', skill: 'Python' });
    expect(tutors.length).toBe(1);
    expect(tutors[0].name).toBe('Mentor Ada');

    // Discovery query for students
    const students = await userService.getDiscoveryUsers({ role: 'student' });
    expect(students.length).toBe(1);
    expect(students[0].name).toBe('Student Charles');
  });
});
