import Rating from '../models/Rating.js';
import Explanation from '../models/Explanation.js';
import User from '../models/User.js';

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

  let rating = await Rating.findOne({ explanation: explanationId, user: userId });
  if (rating) {
    rating.overallScore = overallScore;
    if (rubricScores) rating.rubricScores = rubricScores;
    if (feedback) rating.feedback = feedback;
    await rating.save();
  } else {
    rating = await Rating.create({
      explanation: explanationId,
      user: userId,
      overallScore,
      rubricScores: rubricScores || { clarity: 3, depth: 3, structure: 3 },
      feedback: feedback || ''
    });
  }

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

  // Update Author Elo Reputation
  const author = await User.findById(explanation.author);
  if (author) {
    const delta = (overallScore - 3) * 15;
    author.reputation.elo = Math.max(800, author.reputation.elo + delta);
    author.reputation.ratingCount = (author.reputation.ratingCount || 0) + 1;
    if (author.reputation.elo >= 1400 && !author.reputation.badges.includes('Master Explainer')) {
      author.reputation.badges.push('Master Explainer');
    }
    await author.save();
  }

  return { rating, explanationSummary: explanation };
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
