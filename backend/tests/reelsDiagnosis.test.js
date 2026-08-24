import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as mediaIngestService from '../src/services/mediaIngestService.js';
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

describe('Phase 2 Regression Tests: Diagnostic Bug Checks', () => {
  it('T1: Probe on direct mp4 returns provider=mp4 and status=live or unverified with working fallback', async () => {
    const validMp4 = 'https://www.w3schools.com/html/mov_bbb.mp4';
    const result = await mediaIngestService.probeEmbeddability(validMp4);

    expect(result.source || result.provider).toBe('mp4');
    expect(result.fallbackUrl).toBe(validMp4);
  });

  it('T2: Probe on blocked YouTube video falls back with embeddable=false and working fallbackUrl', async () => {
    const blockedUrl = 'https://www.youtube.com/watch?v=KNOWN_BLOCKED_ID_0000';
    const result = await mediaIngestService.probeEmbeddability(blockedUrl);

    expect(result.embeddable).toBe(false);
    expect(result.fallbackUrl).toBe('https://www.youtube.com/watch?v=KNOWN_BLOCKED_ID_0000');
  });

  it('T3: Post model saves discriminated union fields correctly', async () => {
    const user = await User.create({
      name: 'Tester',
      email: 'test_union@example.com',
      password: 'hashedpassword'
    });

    const post = await Post.create({
      author: user._id,
      content: 'Discriminated Union Test',
      postType: 'reel',
      media: [{
        source: 'mp4',
        url: 'https://www.w3schools.com/html/mov_bbb.mp4',
        status: 'live',
        mime: 'video/mp4',
        sizeBytes: 1024000,
        durationSec: 10,
        embeddable: true,
        fallbackUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        poster: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600'
      }]
    });

    expect(post.media).toHaveLength(1);
    expect(post.media[0].source).toBe('mp4');
    expect(post.media[0].mime).toBe('video/mp4');
    expect(post.media[0].sizeBytes).toBe(1024000);
    expect(post.media[0].status).toBe('live');
  });
});
