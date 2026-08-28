import * as userService from '../services/userService.js';

export const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.params.id || req.user._id);
    res.json(user);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await userService.updateUserProfile(req.user._id, req.body);
    res.json(user);
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'no_file_uploaded', message: 'No avatar file provided' });
    }
    const avatarUrl = `/media/avatars/${req.user._id}/${req.file.filename}`;
    await userService.uploadUserAvatar(req.user._id, avatarUrl);
    res.status(200).json({ url: avatarUrl });
  } catch (error) {
    next(error);
  }
};

export const deleteAvatar = async (req, res, next) => {
  try {
    await userService.deleteUserAvatar(req.user._id);
    res.status(200).json({ message: 'Avatar removed', avatar: null });
  } catch (error) {
    next(error);
  }
};

export const getSkillSwapListings = async (req, res, next) => {
  try {
    const users = await userService.getSkillSwapPartners(req.query.skill);
    res.json(users);
  } catch (error) {
    next(error);
  }
};

export const getDiscovery = async (req, res, next) => {
  try {
    const users = await userService.getDiscoveryUsers({
      role: req.query.role,
      userRoles: req.query.userRoles,
      skill: req.query.skill,
      search: req.query.search,
      excludeUserId: req.user ? req.user._id : undefined
    });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

