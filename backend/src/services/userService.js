import User from '../models/User.js';

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }
  return user;
};

export const updateUserProfile = async (userId, updates) => {
  const allowedFields = ['name', 'bio', 'avatar', 'skillsTeach', 'skillsLearn', 'weeklyAvailability', 'roles', 'role'];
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
