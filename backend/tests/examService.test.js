import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as examService from '../src/services/examService.js';
import * as authService from '../src/services/authService.js';
import * as connectionService from '../src/services/connectionService.js';
import Exam from '../src/models/Exam.js';
import User from '../src/models/User.js';
import Connection from '../src/models/Connection.js';
import Notification from '../src/models/Notification.js';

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
  await Connection.deleteMany({});
  await Notification.deleteMany({});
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

  it('supports customized question types (mcq, code, writing, form)', async () => {
    const supervisor = await authService.registerUser({ name: 'Prof Alice', email: 'alice@ex.com', password: 'password123', role: 'tutor' });
    const examinee = await authService.registerUser({ name: 'Student Bob', email: 'bob@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Comprehensive Software Engineering Final',
      durationMinutes: 90,
      questions: [
        {
          questionText: 'Select true statements regarding React hooks.',
          type: 'mcq',
          options: ['Hooks can be conditional', 'Hooks must be called at top level', 'Hooks replace class lifecycle methods'],
          correctAnswer: 'Hooks must be called at top level',
          points: 10
        },
        {
          questionText: 'Write an asynchronous function to fetch and cache user profiles.',
          type: 'code',
          starterCode: 'async function fetchProfile(id) {\n  // your code\n}',
          language: 'javascript',
          points: 25
        },
        {
          questionText: 'Explain the benefits of normalized real-time socket channels.',
          type: 'writing',
          prompt: 'Write a 200-word analysis on latency and socket room segregation.',
          points: 20
        },
        {
          questionText: 'Course Feedback Form',
          type: 'form',
          formFields: [
            { label: 'Difficulty (1-5)', inputType: 'number' },
            { label: 'Key Learning Takeaway', inputType: 'text' }
          ],
          points: 5
        }
      ]
    });

    expect(exam.questions.length).toBe(4);
    expect(exam.questions[1].type).toBe('code');
    expect(exam.questions[2].type).toBe('writing');
    expect(exam.questions[3].type).toBe('form');
  });

  it('allows exam creator exclusive access to script storage and manual grading', async () => {
    const supervisor = await authService.registerUser({ name: 'Prof Carol', email: 'carol@ex.com', password: 'password123', role: 'tutor' });
    const examinee = await authService.registerUser({ name: 'Dave', email: 'dave@ex.com', password: 'password123' });
    const outsider = await authService.registerUser({ name: 'Eve', email: 'eve@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Algorithms Exam',
      durationMinutes: 45,
      questions: [
        { questionText: 'Implement Binary Search', type: 'code', points: 30 }
      ]
    });

    // Dave submits answer
    await examService.submitExam(exam._id, examinee.user._id, [
      { questionIndex: 0, answer: 'function binarySearch() { return mid; }' }
    ]);

    // Outsider cannot access submissions storage
    await expect(examService.getExamSubmissions(exam._id, outsider.user._id)).rejects.toThrow(/Access denied/);

    // Supervisor can access submissions storage
    const storage = await examService.getExamSubmissions(exam._id, supervisor.user._id);
    expect(storage.submissions.length).toBe(1);
    expect(storage.submissions[0].answers[0].answer).toContain('binarySearch');

    // Supervisor grades Dave's submission
    const graded = await examService.gradeSubmission(exam._id, examinee.user._id, supervisor.user._id, {
      grade: 28,
      feedback: 'Excellent algorithm implementation with optimal time complexity!'
    });

    expect(graded.status).toBe('graded');
    expect(graded.grade).toBe(28);
    expect(graded.feedback).toContain('optimal time complexity');
  });

  it('assigns invigilator role and allows invigilators to access submissions and proctor room', async () => {
    const supervisor = await authService.registerUser({ name: 'Prof Dan', email: 'dan@ex.com', password: 'password123', role: 'tutor' });
    const ta = await authService.registerUser({ name: 'TA Frank', email: 'frank@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Database Systems Midterm',
      durationMinutes: 60,
      questions: []
    });

    const updatedExam = await examService.assignInvigilator(exam._id, supervisor.user._id, ta.user._id);
    expect(updatedExam.invigilators.length).toBe(1);

    // TA Frank can now access submissions storage
    const storage = await examService.getExamSubmissions(exam._id, ta.user._id);
    expect(storage.title).toBe('Database Systems Midterm');
  });

  it('expels examinee from exam room and records expulsion infraction', async () => {
    const supervisor = await authService.registerUser({ name: 'Prof Grace', email: 'grace@ex.com', password: 'password123', role: 'tutor' });
    const examinee = await authService.registerUser({ name: 'Heidi', email: 'heidi@ex.com', password: 'password123' });

    const exam = await examService.createExam(supervisor.user._id, {
      title: 'Cybersecurity Lab Exam',
      durationMinutes: 45,
      questions: []
    });

    const expelled = await examService.expelExaminee(exam._id, supervisor.user._id, examinee.user._id, 'Unauthorized external device detected');
    expect(expelled.status).toBe('expelled');

    const freshExam = await Exam.findById(exam._id);
    const targetExaminee = freshExam.examinees.find(e => e.user.toString() === examinee.user._id.toString());
    expect(targetExaminee.status).toBe('expelled');
  });

  it('notifies connected peers and students when exam is launched', async () => {
    const tutor = await authService.registerUser({ name: 'Tutor Leo', email: 'leo@ex.com', password: 'password123', role: 'tutor' });
    const studentA = await authService.registerUser({ name: 'Student Mia', email: 'mia@ex.com', password: 'password123' });

    // Establish mutual connection
    await Connection.create({
      requester: tutor.user._id,
      recipient: studentA.user._id,
      status: 'accepted'
    });

    const exam = await examService.createExam(tutor.user._id, {
      title: 'Automata Theory Pop Quiz',
      durationMinutes: 20,
      isPublished: true,
      isLaunched: true
    });

    // Check notifications
    const notifs = await Notification.find({ recipient: studentA.user._id, type: 'exam_launched' });
    expect(notifs.length).toBe(1);
    expect(notifs[0].title).toContain('Automata Theory Pop Quiz');
  });
});
