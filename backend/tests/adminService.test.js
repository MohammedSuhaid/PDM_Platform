import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as adminService from '../src/services/adminService.js';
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

describe('adminService', () => {
  it('moderates flagged explanations', async () => {
    const author = await authService.registerUser({ name: 'Author', email: 'a@ex.com', password: 'password123' });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Flagged Content',
      content: 'Inappropriate words'
    });

    await adminService.flagExplanation(expl._id, author.user._id, 'Spam content');
    const queue = await adminService.getModerationQueue();
    expect(queue).toHaveLength(1);

    const approved = await adminService.moderateExplanation(expl._id, 'approve');
    expect(approved.explanation.isFlagged).toBe(false);
  });
});
