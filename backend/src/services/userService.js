import User from '../models/User.js';
import TutoringSession from '../models/TutoringSession.js';
import Explanation from '../models/Explanation.js';
import Rating from '../models/Rating.js';

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  // 1. Mentoring / Tutoring Session Stats (Completed count, 5*, 4*, 3*, 2*, 1* breakdown)
  const sessions = await TutoringSession.find({
    $or: [{ tutor: userId }, { learner: userId }],
    status: 'completed'
  }).lean();

  const sessionStarCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sessionRatingSum = 0;
  let sessionRatingTotal = 0;

  sessions.forEach((s) => {
    const isTutor = s.tutor && s.tutor.toString() === userId.toString();
    const givenRating = isTutor ? s.feedback?.tutorRating : s.feedback?.learnerRating;
    const score = Number(givenRating);
    if (score >= 1 && score <= 5) {
      const rounded = Math.round(score);
      sessionStarCounts[rounded] = (sessionStarCounts[rounded] || 0) + 1;
      sessionRatingSum += score;
      sessionRatingTotal++;
    }
  });

  const sessionStats = {
    totalCompleted: sessions.length,
    ratedCount: sessionRatingTotal,
    averageRating: sessionRatingTotal > 0 ? Number((sessionRatingSum / sessionRatingTotal).toFixed(2)) : 5.0,
    starDistribution: sessionStarCounts
  };

  // 2. Explanations & Peer Review Stats (Published count, 5*, 4*, 3*, 2*, 1* breakdown)
  const explanations = await Explanation.find({ author: userId, isApproved: true }).select('_id averageRating ratingCount').lean();
  const explanationIds = explanations.map((e) => e._id);
  const explanationRatings = explanationIds.length > 0
    ? await Rating.find({ explanation: { $in: explanationIds } }).select('overallScore').lean()
    : [];

  const explanationStarCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let explanationRatingSum = 0;

  explanationRatings.forEach((r) => {
    const score = Number(r.overallScore);
    if (score >= 1 && score <= 5) {
      const rounded = Math.round(score);
      explanationStarCounts[rounded] = (explanationStarCounts[rounded] || 0) + 1;
      explanationRatingSum += score;
    }
  });

  const explanationStats = {
    totalPublished: explanations.length,
    totalReviewsReceived: explanationRatings.length,
    averageRating: explanationRatings.length > 0 ? Number((explanationRatingSum / explanationRatings.length).toFixed(2)) : (explanations.length > 0 ? 5.0 : 0),
    starDistribution: explanationStarCounts
  };

  const userObj = user.toObject ? user.toObject() : user;
  return {
    ...userObj,
    sessionStats,
    explanationStats
  };
};

export const updateUserProfile = async (userId, updates) => {
  const allowedFields = ['name', 'bio', 'avatar', 'skillsTeach', 'skillsLearn', 'weeklyAvailability', 'roles', 'role', 'preferences', 'isAcceptingSessions'];
  const sanitizedUpdates = {};

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      sanitizedUpdates[field] = updates[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: sanitizedUpdates },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  return user;
};

export const uploadUserAvatar = async (userId, avatarUrl) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: avatarUrl } },
    { new: true }
  ).select('-password');
  return user;
};

export const deleteUserAvatar = async (userId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: null } },
    { new: true }
  ).select('-password');
  return user;
};

export const getSkillSwapPartners = async (skillToLearn) => {
  const query = {};
  if (skillToLearn) {
    query.skillsTeach = { $regex: new RegExp(skillToLearn, 'i') };
  }
  return await User.find(query).select('name avatar bio skillsTeach skillsLearn reputation');
};

export const getDiscoveryUsers = async ({ role, userRoles, skill, search, excludeUserId }) => {
  const query = {};

  if (excludeUserId) {
    query._id = { $ne: excludeUserId };
  }

  const targetRole = role || userRoles;
  if (targetRole) {
    query.$or = [
      { role: targetRole },
      { roles: targetRole }
    ];
  } else {
    query.role = { $ne: 'admin' };
  }

  if (skill) {
    const skillRegex = new RegExp(skill, 'i');
    if (query.$or) {
      query.$and = [
        { $or: query.$or },
        { $or: [{ skillsTeach: skillRegex }, { skillsLearn: skillRegex }] }
      ];
      delete query.$or;
    } else {
      query.$or = [{ skillsTeach: skillRegex }, { skillsLearn: skillRegex }];
    }
  }

  if (search) {
    const searchRegex = new RegExp(search, 'i');
    if (query.$and) {
      query.$and.push({
        $or: [{ name: searchRegex }, { bio: searchRegex }]
      });
    } else {
      query.name = searchRegex;
    }
  }

  return await User.find(query)
    .select('name avatar bio role roles skillsTeach skillsLearn weeklyAvailability reputation tokenBalance isAcceptingSessions')
    .sort({ 'reputation.elo': -1 });
};

