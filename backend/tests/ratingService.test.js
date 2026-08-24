import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as ratingService from '../src/services/ratingService.js';
import * as explanationService from '../src/services/explanationService.js';
import * as authService from '../src/services/authService.js';
import Rating from '../src/models/Rating.js';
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
  await Rating.deleteMany({});
  await Explanation.deleteMany({});
  await User.deleteMany({});
});

describe('ratingService Comprehensive Tests (F7 → F9)', () => {
  it('creates peer rating with 5-star score and rubric dimensions and updates author Elo', async () => {
    const author = await authService.registerUser({
      name: 'Author',
      email: 'rate_auth@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Rater',
      email: 'rater@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Rating Target Lesson',
      content: 'High clarity material'
    });

    const res = await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 5,
      rubricScores: { clarity: 5, depth: 4, structure: 5 },
      feedback: 'Outstanding explanation!'
    });

    expect(res.rating.overallScore).toBe(5);
    expect(res.rating.rubricScores.clarity).toBe(5);

    const updatedExpl = await Explanation.findById(expl._id);
    expect(updatedExpl.averageRating).toBe(5);
    expect(updatedExpl.ratingBreakdown.clarity).toBe(5);

    const updatedAuthor = await User.findById(author.user._id);
    expect(updatedAuthor.reputation.elo).toBeGreaterThan(1200);
  });

  it('rejects self-rating', async () => {
    const author = await authService.registerUser({
      name: 'Self Rater',
      email: 'self_rate@example.com',
      password: 'password123'
    });

    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Self Rate Lesson',
      content: 'Material'
    });

    await expect(
      ratingService.submitRating(author.user._id, {
        explanationId: expl._id,
        overallScore: 5
      })
    ).rejects.toThrow('Cannot rate your own explanation');
  });

  it('applies nightly reputation decay for inactive high-Elo accounts', async () => {
    const user = await authService.registerUser({
      name: 'Decay User',
      email: 'decay@example.com',
      password: 'password123'
    });

    await User.findByIdAndUpdate(user.user._id, {
      'reputation.elo': 1500
    });

    const result = await ratingService.applyNightlyDecay();
    expect(result.usersUpdated).toBeGreaterThanOrEqual(1);

    const decayedUser = await User.findById(user.user._id);
    expect(decayedUser.reputation.elo).toBe(1495);
  });
});
