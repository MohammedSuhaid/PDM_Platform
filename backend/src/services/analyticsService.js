import User from '../models/User.js';
import TutoringSession from '../models/TutoringSession.js';
import Explanation from '../models/Explanation.js';
import SkillPointTransaction from '../models/SkillPointTransaction.js';
import Post from '../models/Post.js';

export const getLearnerMetrics = async (userId) => {
  const user = await User.findById(userId).select('-password');
  const sessions = await TutoringSession.find({ learner: userId });
  const authoredExplanations = await Explanation.find({ author: userId });
  const transactions = await SkillPointTransaction.find({ $or: [{ fromUser: userId }, { toUser: userId }] });

  return {
    reputation: user?.reputation || { elo: 1200, ratingCount: 0, badges: [] },
    totalSessionsAttended: sessions.length,
    completedSessions: sessions.filter(s => s.status === 'completed').length,
    authoredExplanationsCount: authoredExplanations.length,
    tokenBalance: user?.tokenBalance || 0,
    transactionCount: transactions.length
  };
};

export const exportGDPRData = async (userId) => {
  const user = await User.findById(userId).select('-password');
  const explanations = await Explanation.find({ author: userId });
  const posts = await Post.find({ author: userId });
  const sessions = await TutoringSession.find({ $or: [{ tutor: userId }, { learner: userId }] });
  const transactions = await SkillPointTransaction.find({ $or: [{ fromUser: userId }, { toUser: userId }] });

  const exportTimestamp = new Date();

  return {
    exportedAt: exportTimestamp,
    exportDate: exportTimestamp,
    user,
    profile: user,
    explanations,
    posts,
    tutoringSessions: sessions,
    sessions,
    tokenTransactions: transactions,
    transactions
  };
};
