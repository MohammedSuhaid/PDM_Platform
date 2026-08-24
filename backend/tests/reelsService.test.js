import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as reelsService from '../src/services/reelsService.js';
import * as postService from '../src/services/postService.js';
import * as authService from '../src/services/authService.js';
import Post from '../src/models/Post.js';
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
  await Post.deleteMany({});
  await User.deleteMany({});
});

describe('reelsService Comprehensive Tests (F3, F37)', () => {
  it('retrieves educational reels filtered by topic', async () => {
    const creator = await authService.registerUser({
      name: 'Reel Creator',
      email: 'reel_user@example.com',
      password: 'password123'
    });

    await postService.createPost(creator.user._id, {
      content: 'Docker in 60 Seconds',
      videoUrl: 'https://www.youtube.com/watch?v=gAkwW2tuIqE',
      topic: 'DevOps',
      postType: 'reel'
    });

    await postService.createPost(creator.user._id, {
      content: 'React Hooks Breakdown',
      videoUrl: 'https://www.youtube.com/watch?v=dpw9EHDh2bM',
      topic: 'React',
      postType: 'reel'
    });

    const devOpsReels = await reelsService.getEducationalReels({ topic: 'DevOps' });
    expect(devOpsReels).toHaveLength(1);
    expect(devOpsReels[0].topic).toBe('DevOps');

    const allReels = await reelsService.getEducationalReels({ topic: 'All' });
    expect(allReels).toHaveLength(2);
  });
});
