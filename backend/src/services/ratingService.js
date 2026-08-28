import Rating from '../models/Rating.js';
import Explanation from '../models/Explanation.js';
import User from '../models/User.js';

const normalizeScore = (val, fallback = 3) => {
  const num = Number(val);
  if (isNaN(num)) return fallback;
  // If provided on a 10-point scale (e.g. 6 to 10), gracefully scale down to 5-star range
  if (num > 5 && num <= 10) {
    return Math.min(5, Math.max(1, Math.round(num / 2)));
  }
  return Math.min(5, Math.max(1, Math.round(num)));
};

export const submitRating = async (userId, { explanationId, overallScore, rubricScores, feedback }) => {
  const explanation = await Explanation.findById(explanationId);
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  if (explanation.author.toString() === userId.toString()) {
    const error = new Error('Cannot rate your own explanation');
    error.statusCode = 400;
    throw error;
  }

  const safeRubricScores = {
    clarity: normalizeScore(rubricScores?.clarity, 3),
    depth: normalizeScore(rubricScores?.depth, 3),
    structure: normalizeScore(rubricScores?.structure, 3)
  };

  // F7/F8: Compute composite evaluation score from multi-criteria rubric dimensions
  const rubricComposite = Math.min(
    5,
    Math.max(1, Math.round((safeRubricScores.clarity * 0.4) + (safeRubricScores.depth * 0.35) + (safeRubricScores.structure * 0.25)))
  );

  let safeOverallScore = Number(overallScore);
  if (!safeOverallScore || isNaN(safeOverallScore) || (rubricScores && safeOverallScore === 5 && rubricComposite !== 5)) {
    safeOverallScore = rubricComposite;
  } else {
    safeOverallScore = normalizeScore(safeOverallScore, rubricComposite);
  }

  const existingRating = await Rating.findOne({ explanation: explanationId, user: userId });
  if (existingRating) {
    const error = new Error('You have already submitted an evaluation for this explanation');
    error.statusCode = 400;
    throw error;
  }

  const rating = await Rating.create({
    explanation: explanationId,
    user: userId,
    overallScore: safeOverallScore,
    rubricScores: safeRubricScores,
    feedback: feedback || ''
  });

  const allRatings = await Rating.find({ explanation: explanationId });
  const count = allRatings.length;
  const avgOverall = allRatings.reduce((sum, r) => sum + r.overallScore, 0) / count;
  const avgClarity = allRatings.reduce((sum, r) => sum + (r.rubricScores?.clarity || 3), 0) / count;
  const avgDepth = allRatings.reduce((sum, r) => sum + (r.rubricScores?.depth || 3), 0) / count;
  const avgStructure = allRatings.reduce((sum, r) => sum + (r.rubricScores?.structure || 3), 0) / count;

  explanation.averageRating = Number(avgOverall.toFixed(2));
  explanation.ratingCount = count;
  explanation.ratingBreakdown = {
    clarity: Number(avgClarity.toFixed(2)),
    depth: Number(avgDepth.toFixed(2)),
    structure: Number(avgStructure.toFixed(2))
  };
  await explanation.save();

  // Update Author Elo Reputation & Token Gain/Loss
  const author = await User.findById(explanation.author);
  let authorTokenBalance = undefined;
  if (author) {
    const delta = (safeOverallScore - 3) * 15;
    author.reputation.elo = Math.max(800, author.reputation.elo + delta);
    author.reputation.ratingCount = (author.reputation.ratingCount || 0) + 1;
    if (author.reputation.elo >= 1400 && !author.reputation.badges.includes('Master Explainer')) {
      author.reputation.badges.push('Master Explainer');
    }
    await author.save();

    // Gain or lose token points based on evaluation (5★: +10, 4★: +5, 3★: 0, 2★: -5, 1★: -10)
    const tokenDelta = (safeOverallScore - 3) * 5;
    const { awardOrDeductRatingTokens } = await import('./tokenService.js');
    const tokenRes = await awardOrDeductRatingTokens(
      author._id,
      tokenDelta,
      'explanation_rating',
      `explanation_${explanationId}_${userId}`
    );
    if (tokenRes) {
      authorTokenBalance = tokenRes.newBalance;
    }
  }

  return { rating, explanationSummary: explanation, authorTokenBalance };
};

export const getExplanationRatings = async (explanationId) => {
  return await Rating.find({ explanation: explanationId }).populate('user', 'name avatar');
};

export const applyNightlyDecay = async () => {
  const users = await User.find({ 'reputation.elo': { $gt: 1200 } });
  let updated = 0;
  for (const user of users) {
    user.reputation.elo = Math.max(1200, user.reputation.elo - 5);
    await user.save();
    updated++;
  }
  return { usersUpdated: updated };
};

export const submitSessionRating = async (userId, { sessionId, targetUserId, rating, rubricScores, feedback, comments }) => {
  const { processSessionRating } = await import('./reputationService.js');
  return await processSessionRating(sessionId, userId, targetUserId, { rating, rubricScores, feedback, comments });
};

