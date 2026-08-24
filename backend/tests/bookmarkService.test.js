import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as bookmarkService from '../src/services/bookmarkService.js';
import * as explanationService from '../src/services/explanationService.js';
import * as authService from '../src/services/authService.js';
import Bookmark from '../src/models/Bookmark.js';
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
  await Bookmark.deleteMany({});
  await Explanation.deleteMany({});
  await User.deleteMany({});
});

describe('bookmarkService Comprehensive Tests (F12)', () => {
  it('toggles bookmark on and off for an explanation', async () => {
    const author = await authService.registerUser({
      name: 'Author',
      email: 'bm_auth@example.com',
      password: 'password123'
    });
    const user = await authService.registerUser({
      name: 'Bookmarker',
      email: 'bm_user@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Bookmarkable Material',
      content: 'Important reference data'
    });

    const saved = await bookmarkService.toggleBookmark(user.user._id, expl._id);
    expect(saved.bookmarked).toBe(true);

    const bookmarks = await bookmarkService.getUserBookmarks(user.user._id);
    expect(bookmarks).toHaveLength(1);
    expect(bookmarks[0]._id.toString()).toBe(expl._id.toString());

    const removed = await bookmarkService.toggleBookmark(user.user._id, expl._id);
    expect(removed.bookmarked).toBe(false);

    const emptyBookmarks = await bookmarkService.getUserBookmarks(user.user._id);
    expect(emptyBookmarks).toHaveLength(0);
  });
});
