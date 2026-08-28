import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User.js';
import Post from '../src/models/Post.js';
import Explanation from '../src/models/Explanation.js';
import TutoringSession from '../src/models/TutoringSession.js';
import Exam from '../src/models/Exam.js';
import * as postService from '../src/services/postService.js';
import * as tutoringService from '../src/services/tutoringService.js';
import * as examService from '../src/services/examService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Multi-User Rooms, Streaming & Sharing Enhancements (F18, F19, F33, F34, F40)', () => {
  let tutor, studentA, studentB;

  beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
    await Explanation.deleteMany({});
    await TutoringSession.deleteMany({});
    await Exam.deleteMany({});

    tutor = await User.create({
      name: 'Diego Tutor',
      email: 'diego@test.com',
      password: 'password123',
      role: 'tutor'
    });

    studentA = await User.create({
      name: 'Aisha Student',
      email: 'aisha@test.com',
      password: 'password123',
      role: 'student'
    });

    studentB = await User.create({
      name: 'Brian Student',
      email: 'brian@test.com',
      password: 'password123',
      role: 'student'
    });
  });

  // Task 1: Resharing posts and explanations (F40)
  it('Task 1: increments sharesCount and reshared post embedding when sharing an explanation', async () => {
    const explanation = await Explanation.create({
      title: 'Distributed Hash Tables & Consistent Hashing',
      content: 'Consistent hashing minimizes key remapping during node scaling.',
      author: tutor._id,
      tags: ['System Design', 'Algorithms']
    });

    const shared = await postService.sharePost(studentA._id, {
      sharedExplanationId: explanation._id,
      commentary: 'Essential read for system design interviews!'
    });

    expect(shared.postType).toBe('shared');
    expect(shared.shareCommentary).toBe('Essential read for system design interviews!');
    expect(shared.sharedExplanation._id.toString()).toBe(explanation._id.toString());
    expect(shared.sharedExplanation.title).toBe('Distributed Hash Tables & Consistent Hashing');

    // Also verify sharing a standard post increments parent sharesCount
    const post = await Post.create({
      author: tutor._id,
      content: 'Welcome to Advanced Systems 101'
    });

    const sharedPostRes = await postService.sharePost(studentB._id, {
      originalPostId: post._id,
      commentary: 'Ready to learn!'
    });

    expect(sharedPostRes.postType).toBe('shared');
    expect(sharedPostRes.sharedPost._id.toString()).toBe(post._id.toString());

    const reloadedPost = await Post.findById(post._id);
    expect(reloadedPost.sharesCount).toBe(1);
  });

  // Task 2: Multi-Student Tutoring Session & Dynamic Room Provisioning (F18, F19)
  it('Task 2: auto-provisions roomId and invites multiple students to private tutoring session', async () => {
    const session = await tutoringService.requestSession(studentA._id, {
      tutorId: tutor._id,
      skill: 'Distributed Systems'
    });

    expect(session.status).toBe('pending');

    // Tutor accepts/confirms session
    const scheduled = await tutoringService.updateSessionStatus(session._id, tutor._id, 'scheduled');
    expect(scheduled.status).toBe('scheduled');
    expect(scheduled.roomId).toBe(`room_${session._id}`);

    // Tutor invites student B into the session
    const updated = await tutoringService.inviteStudentsToSession(session._id, tutor._id, [studentB._id]);
    const studentIdsStr = updated.studentIds.map(s => (s._id || s).toString());
    expect(studentIdsStr).toContain(studentA._id.toString());
    expect(studentIdsStr).toContain(studentB._id.toString());

    // Both studentA and studentB find session in their user sessions
    const sessionsB = await tutoringService.getUserSessions(studentB._id);
    expect(sessionsB.length).toBeGreaterThanOrEqual(1);
    expect(sessionsB[0]._id.toString()).toBe(session._id.toString());
  });

  // Task 3: Exam Candidate Invite Engine (F33, F46)
  it('Task 3: invites candidates to an examination room with status "invited"', async () => {
    const exam = await examService.createExam(tutor._id, {
      title: 'Advanced Computer Networks Exam',
      durationMinutes: 60,
      questions: [
        { questionText: 'What is BGP?', options: ['Border Gateway Protocol', 'Binary Grid Parser'], correctAnswer: 'Border Gateway Protocol' }
      ]
    });

    expect(exam.examinees.length).toBe(0);

    const updatedExam = await examService.inviteExaminees(exam._id, tutor._id, [studentA._id, studentB._id]);
    expect(updatedExam.examinees.length).toBe(2);

    const examineeUserIds = updatedExam.examinees.map(e => (e.user._id || e.user).toString());
    expect(examineeUserIds).toContain(studentA._id.toString());
    expect(examineeUserIds).toContain(studentB._id.toString());
    expect(updatedExam.examinees[0].status).toBe('invited');
  });
});
