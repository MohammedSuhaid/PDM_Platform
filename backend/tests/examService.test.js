import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as examService from '../src/services/examService.js';
import * as authService from '../src/services/authService.js';
import Exam from '../src/models/Exam.js';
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
  await Exam.deleteMany({});
  await User.deleteMany({});
});

describe('examService', () => {
  it('creates exam and auto-scores examinee submissions', async () => {
    const supervisor = await authService.registerUser({ name: 'Supervisor', email: 'sup@ex.com', password: 'password123', role: 'tutor' });
    const examinee = await authService.registerUser({ name: 'Examinee', email: 'ex@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Math Quiz',
      durationMinutes: 30,
      examineeIds: [examinee.user._id],
      questions: [
        {
          questionText: 'What is 5 + 5?',
          type: 'mcq',
          options: ['8', '10', '12'],
          correctAnswer: '10',
          points: 10
        }
      ]
    });

    const submission = await examService.submitExam(exam._id, examinee.user._id, [
      { questionIndex: 0, answer: '10' }
    ]);

    expect(submission.score).toBe(10);
    expect(submission.status).toBe('submitted');
  });

  it('records anti-cheating tab infractions and auto-flags on threshold', async () => {
    const supervisor = await authService.registerUser({ name: 'Supervisor', email: 'sup2@ex.com', password: 'password123' });
    const examinee = await authService.registerUser({ name: 'Examinee', email: 'ex2@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Strict Exam',
      durationMinutes: 30,
      examineeIds: [examinee.user._id],
      questions: []
    });

    await examService.recordInfraction(exam._id, examinee.user._id, { type: 'tab_switch' });
    await examService.recordInfraction(exam._id, examinee.user._id, { type: 'tab_switch' });
    const finalInfraction = await examService.recordInfraction(exam._id, examinee.user._id, { type: 'tab_switch' });

    expect(finalInfraction.infractionCount).toBe(3);
    expect(finalInfraction.status).toBe('flagged');
  });
});
