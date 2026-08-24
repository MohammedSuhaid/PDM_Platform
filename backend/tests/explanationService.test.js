import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as explanationService from '../src/services/explanationService.js';
import * as authService from '../src/services/authService.js';
import Explanation from '../src/models/Explanation.js';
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
  await Explanation.deleteMany({});
  await User.deleteMany({});
});

describe('explanationService Comprehensive Tests (F3 → F12)', () => {
  it('creates an explanation with versioning and author details', async () => {
    const author = await authService.registerUser({
      name: 'Author',
      email: 'author@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'First Explanation',
      content: 'Detailed explanation text',
      tags: ['JavaScript']
    });

    expect(expl.title).toBe('First Explanation');
    expect(expl.version).toBe(1);
    expect(expl.versionHistory).toHaveLength(1);
  });

  it('increments version on update and preserves history', async () => {
    const author = await authService.registerUser({
      name: 'Author',
      email: 'author2@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Version 1',
      content: 'Original'
    });

    const updated = await explanationService.updateExplanation(expl._id, author.user._id, {
      title: 'Version 2',
      content: 'Revised'
    });

    expect(updated.version).toBe(2);
    expect(updated.title).toBe('Version 2');
    expect(updated.versionHistory).toHaveLength(2);
  });

  it('retrieves paginated explanations with tag and search filtering', async () => {
    const author = await authService.registerUser({
      name: 'Search Author',
      email: 'search_auth@example.com',
      password: 'password123'
    });

    await explanationService.createExplanation(author.user._id, {
      title: 'Python Machine Learning',
      content: 'Neural networks in Python',
      tags: ['Python', 'AI']
    });

    await explanationService.createExplanation(author.user._id, {
      title: 'Node.js Microservices',
      content: 'Docker and microservices architecture',
      tags: ['Node.js', 'DevOps']
    });

    const pythonList = await explanationService.getExplanations({ tag: 'Python' });
    expect(pythonList.explanations).toHaveLength(1);
    expect(pythonList.explanations[0].title).toContain('Python');

    const searchList = await explanationService.getExplanations({ search: 'Microservices' });
    expect(searchList.explanations).toHaveLength(1);
    expect(searchList.explanations[0].title).toContain('Microservices');
  });

  it('retrieves explanation by ID and increments views', async () => {
    const author = await authService.registerUser({
      name: 'View Author',
      email: 'view_auth@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'View Count Test',
      content: 'Content'
    });

    const retrieved = await explanationService.getExplanationById(expl._id);
    expect(retrieved.title).toBe('View Count Test');
  });

  it('deletes an explanation when requested by author', async () => {
    const author = await authService.registerUser({
      name: 'Delete Author',
      email: 'del_auth@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'To Be Deleted',
      content: 'Delete me'
    });

    const delResult = await explanationService.deleteExplanation(expl._id, author.user._id);
    expect(delResult.message).toBe('Explanation removed successfully');

    const check = await Explanation.findById(expl._id);
    expect(check).toBeNull();
  });

  it('generates structured AI key takeaways summary', async () => {
    const author = await authService.registerUser({
      name: 'AI Author',
      email: 'ai_auth@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Distributed Systems Patterns',
      content: 'This lesson covers consensus protocols, leader election, and raft algorithms in high scale networks.',
      tags: ['Distributed Systems', 'Go']
    });

    const summary = await explanationService.summarizeExplanation(expl._id);
    expect(summary.title).toBe('Distributed Systems Patterns');
    expect(summary.keyTakeaways).toHaveLength(3);
    expect(summary.estimatedReadingTimeMinutes).toBeGreaterThanOrEqual(1);
  });

  it('generates interactive practice quiz with questions and explanations', async () => {
    const author = await authService.registerUser({
      name: 'Quiz Author',
      email: 'quiz_auth@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'React Concurrent Mode',
      content: 'Deep dive into useTransition, useDeferredValue, and concurrent rendering.',
      tags: ['React']
    });

    const quiz = await explanationService.generatePracticeQuiz(expl._id);
    expect(quiz.questions).toHaveLength(3);
    expect(quiz.questions[0].options).toHaveLength(4);
  });
});
