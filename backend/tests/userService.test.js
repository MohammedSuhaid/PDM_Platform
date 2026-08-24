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
});
