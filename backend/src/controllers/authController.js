import * as authService from '../services/authService.js';

export const register = async (req, res, next) => {
  try {
    const data = await authService.registerUser(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const data = await authService.loginUser(req.body);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const data = await authService.refreshAccessToken(req.body.refreshToken);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const requestReset = async (req, res, next) => {
  try {
    const data = await authService.requestPasswordReset(req.body.email);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const data = await authService.resetPassword(req.body.token, req.body.newPassword);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.json({ user: req.user });
};
