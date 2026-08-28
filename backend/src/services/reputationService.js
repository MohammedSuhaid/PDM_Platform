import User from '../models/User.js';
import TutoringSession from '../models/TutoringSession.js';

/**
 * Updates a user's Elo rating and appends merit badges if thresholds are met.
 */
export const updateEloScore = async (userId, delta, reason = 'peer_review') => {
  const user = await User.findById(userId);
  if (!user) return null;

  if (!user.reputation) {
    user.reputation = { elo: 1200, ratingCount: 0, badges: [] };
  }

  user.reputation.elo = Math.max(800, (user.reputation.elo || 1200) + delta);
  user.reputation.ratingCount = (user.reputation.ratingCount || 0) + 1;

  if (user.reputation.elo >= 1400 && !user.reputation.badges.includes('Master Explainer')) {
    user.reputation.badges.push('Master Explainer');
  }
  if (user.reputation.elo >= 1500 && !user.reputation.badges.includes('Top Peer Tutor')) {
    user.reputation.badges.push('Top Peer Tutor');
  }

  await user.save();
  return user.reputation;
};

/**
 * Processes a post-session evaluation, updating session feedback and target user's Elo score.
 */
export const processSessionRating = async (sessionId, raterUserId, targetUserId, { rating, rubricScores, feedback, comments }) => {
  const session = await TutoringSession.findById(sessionId);
  if (!session) {
    const err = new Error('Session not found');
    err.statusCode = 404;
    throw err;
  }

  const score = Number(rating) || 5;
  const delta = (score - 3) * 15;

  // Resolve target user if not explicitly passed
  let resolvedTargetId = targetUserId;
  if (!resolvedTargetId) {
    const isLearner = session.learner.toString() === raterUserId.toString();
    resolvedTargetId = isLearner ? session.tutor : session.learner;
  }

  // Update session feedback
  if (!session.feedback) session.feedback = {};
  const isTargetTutor = session.tutor.toString() === resolvedTargetId.toString();

  if (isTargetTutor) {
    session.feedback.tutorRating = score;
  } else {
    session.feedback.learnerRating = score;
  }
  session.feedback.comments = comments || feedback || session.feedback.comments || '';
  await session.save();

  // Update target user's reputation
  const targetReputation = await updateEloScore(resolvedTargetId, delta, 'session_rating');

  // Token gain / loss based on session rating (5★: +10, 4★: +5, 3★: 0, 2★: -5, 1★: -10)
  let targetTokenBalance = undefined;
  const tokenDelta = (score - 3) * 5;
  try {
    const { awardOrDeductRatingTokens } = await import('./tokenService.js');
    const tokenRes = await awardOrDeductRatingTokens(
      resolvedTargetId,
      tokenDelta,
      'session_rating',
      `session_${sessionId}_${raterUserId}`
    );
    if (tokenRes) {
      targetTokenBalance = tokenRes.newBalance;
    }
  } catch (txErr) {
    console.warn('Session rating token award warning:', txErr);
  }

  return {
    sessionId: session._id,
    targetUserId: resolvedTargetId,
    score,
    feedback: session.feedback,
    reputation: targetReputation,
    tokenBalance: targetTokenBalance
  };
};

/**
 * Nightly Elo decay for inactive high-ranking users
 */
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
