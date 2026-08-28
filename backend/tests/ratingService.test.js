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

  it('gracefully normalizes and clamps 10-point rubric scores (e.g. 8) to 5-star scale without schema validation errors', async () => {
    const author = await authService.registerUser({
      name: 'Author 2',
      email: 'auth2@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Rater 2',
      email: 'rater2@example.com',
      password: 'password123'
    });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Scalability Target Lesson',
      content: 'Material content'
    });

    const res = await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 5,
      rubricScores: { clarity: 8, depth: 8, structure: 8 },
      feedback: 'Great depth!'
    });

    expect(res.rating.rubricScores.clarity).toBeLessThanOrEqual(5);
    expect(res.rating.rubricScores.clarity).toBe(4); // 8 / 2 = 4
    expect(res.rating.rubricScores.depth).toBe(4);
    expect(res.rating.rubricScores.structure).toBe(4);
  });

  it('enforces single review per user and rejects duplicate evaluation attempts', async () => {
    const author = await authService.registerUser({
      name: 'Author 3',
      email: 'auth3@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Rater 3',
      email: 'rater3@example.com',
      password: 'password123'
    });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'One Review Lesson',
      content: 'Material'
    });

    await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 5,
      rubricScores: { clarity: 5, depth: 5, structure: 5 },
      feedback: 'First review'
    });

    // Second attempt must reject
    await expect(
      ratingService.submitRating(rater.user._id, {
        explanationId: expl._id,
        overallScore: 4,
        rubricScores: { clarity: 4, depth: 4, structure: 4 },
        feedback: 'Second review'
      })
    ).rejects.toThrow('You have already submitted an evaluation for this explanation');
  });

  it('dynamically computes overallScore based on rubric evaluation instead of defaulting to 5', async () => {
    const author = await authService.registerUser({
      name: 'Author 4',
      email: 'auth4@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Rater 4',
      email: 'rater4@example.com',
      password: 'password123'
    });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Rubric Calculation Target',
      content: 'Testing score calculation'
    });

    const res = await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 5,
      rubricScores: { clarity: 2, depth: 3, structure: 2 }
    });

    // Weighted: (2 * 0.4) + (3 * 0.35) + (2 * 0.25) = 2.35 -> 2
    expect(res.rating.overallScore).toBe(2);
  });

  it('awards token points to author when explanation receives a 5-star rating (+10 tokens)', async () => {
    const author = await authService.registerUser({
      name: 'Reward Author',
      email: 'reward_auth@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Reward Rater',
      email: 'reward_rater@example.com',
      password: 'password123'
    });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Top Quality Lesson',
      content: 'Excellent pedagogical content'
    });

    const initialAuthor = await User.findById(author.user._id);
    const initialBalance = initialAuthor.tokenBalance ?? 100;

    await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 5,
      rubricScores: { clarity: 5, depth: 5, structure: 5 }
    });

    const updatedAuthor = await User.findById(author.user._id);
    expect(updatedAuthor.tokenBalance).toBe(initialBalance + 10);
  });

  it('deducts token points from author when explanation receives a 1-star rating (-10 tokens)', async () => {
    const author = await authService.registerUser({
      name: 'Deduct Author',
      email: 'deduct_auth@example.com',
      password: 'password123'
    });
    const rater = await authService.registerUser({
      name: 'Deduct Rater',
      email: 'deduct_rater@example.com',
      password: 'password123'
    });
    const expl = await explanationService.createExplanation(author.user._id, {
      title: 'Poor Quality Lesson',
      content: 'Needs heavy revision'
    });

    const initialAuthor = await User.findById(author.user._id);
    const initialBalance = initialAuthor.tokenBalance ?? 100;

    await ratingService.submitRating(rater.user._id, {
      explanationId: expl._id,
      overallScore: 1,
      rubricScores: { clarity: 1, depth: 1, structure: 1 }
    });

    const updatedAuthor = await User.findById(author.user._id);
    expect(updatedAuthor.tokenBalance).toBe(Math.max(0, initialBalance - 10));
  });
});
