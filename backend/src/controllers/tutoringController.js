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
