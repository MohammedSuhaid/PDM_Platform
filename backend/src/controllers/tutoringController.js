import * as tutoringService from '../services/tutoringService.js';

export const getMatches = async (req, res, next) => {
  try {
    const matches = await tutoringService.findMatches(req.user._id, req.query.skill || '');
    res.json(matches);
  } catch (error) {
    next(error);
  }
};

export const requestSession = async (req, res, next) => {
  try {
    const session = await tutoringService.requestSession(req.user._id, req.body);
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const session = await tutoringService.updateSessionStatus(req.params.id, req.user._id, req.body.status);
    res.json(session);
  } catch (error) {
    next(error);
  }
};

export const getMySessions = async (req, res, next) => {
  try {
    const sessions = await tutoringService.getUserSessions(req.user._id);
    res.json(sessions);
  } catch (error) {
    next(error);
  }
};

export const createJoint = async (req, res, next) => {
  try {
    const explanation = await tutoringService.createJointExplanation(req.params.sessionId, req.user._id, req.body);
    res.status(201).json(explanation);
  } catch (error) {
    next(error);
  }
};

export const rateSession = async (req, res, next) => {
  try {
    const { processSessionRating } = await import('../services/reputationService.js');
    const result = await processSessionRating(
      req.params.id,
      req.user._id,
      req.body.targetUserId,
      req.body
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const inviteStudents = async (req, res, next) => {
  try {
    const studentIds = req.body.studentIds || (req.body.studentId ? [req.body.studentId] : []);
    const session = await tutoringService.inviteStudentsToSession(req.params.id, req.user._id, studentIds);
    res.json(session);
  } catch (error) {
    next(error);
  }
};

export const toggleAvailability = async (req, res, next) => {
  try {
    const result = await tutoringService.setTutorSessionAvailability(
      req.user._id,
      req.body.isAcceptingSessions
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getAvailability = async (req, res, next) => {
  try {
    const User = (await import('../models/User.js')).default;
    const user = await User.findById(req.user._id).select('isAcceptingSessions');
    res.json({ isAcceptingSessions: user?.isAcceptingSessions !== false });
  } catch (error) {
    next(error);
  }
};


