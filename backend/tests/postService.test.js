import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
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

describe('postService Comprehensive Unit & Integration Tests (F37 → F40)', () => {
  it('creates a standard text post tagged with a topic', async () => {
    const author = await authService.registerUser({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123'
    });

    const post = await postService.createPost(author.user._id, {
      content: 'Hello NexusEdu world!',
      topic: 'JavaScript'
    });

    expect(post.content).toBe('Hello NexusEdu world!');
    expect(post.topic).toBe('JavaScript');
    expect(post.postType).toBe('post');
    expect(post.author.name).toBe('Alice');
  });

  it('fetches posts filtered by topic', async () => {
    const author = await authService.registerUser({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123'
    });

    await postService.createPost(author.user._id, { content: 'JS Post', topic: 'JavaScript' });
    await postService.createPost(author.user._id, { content: 'Python Post', topic: 'Python' });

    const jsFeed = await postService.getFeedPosts({ topic: 'JavaScript' });
    expect(jsFeed.posts).toHaveLength(1);
    expect(jsFeed.posts[0].topic).toBe('JavaScript');

    const allFeed = await postService.getFeedPosts({});
    expect(allFeed.posts.length).toBeGreaterThanOrEqual(2);
  });

  it('toggles post like state atomically', async () => {
    const author = await authService.registerUser({
      name: 'Liker',
      email: 'liker@example.com',
      password: 'password123'
    });

    const post = await postService.createPost(author.user._id, { content: 'Likeable content' });

    const likedPost = await postService.toggleLike(post._id, author.user._id);
    expect(likedPost.likes).toHaveLength(1);

    const unlikedPost = await postService.toggleLike(post._id, author.user._id);
    expect(unlikedPost.likes).toHaveLength(0);
  });

  it('adds nested comments to a post', async () => {
    const author = await authService.registerUser({
      name: 'Commenter',
      email: 'commenter@example.com',
      password: 'password123'
    });

    const post = await postService.createPost(author.user._id, { content: 'Discuss this topic' });

    const comments = await postService.addComment(post._id, author.user._id, 'Insightful post!');
    expect(comments).toHaveLength(1);
    expect(comments[0].text).toBe('Insightful post!');
  });

  it('shares a post with custom commentary', async () => {
    const originalAuthor = await authService.registerUser({
      name: 'Author Original',
      email: 'orig@example.com',
      password: 'password123'
    });

    const sharer = await authService.registerUser({
      name: 'Sharer User',
      email: 'sharer@example.com',
      password: 'password123'
    });

    const origPost = await postService.createPost(originalAuthor.user._id, { content: 'Original thought' });

    const shared = await postService.sharePost(origPost._id, sharer.user._id, 'Check this out!');
    expect(shared.postType).toBe('shared');
    expect(shared.shareCommentary).toBe('Check this out!');
    expect(shared.sharedPost._id.toString()).toBe(origPost._id.toString());
  });
});
