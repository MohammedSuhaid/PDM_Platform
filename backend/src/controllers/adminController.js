import * as adminService from '../services/adminService.js';

export const getQueue = async (req, res, next) => {
  try {
    const queue = await adminService.getModerationQueue();
    res.json(queue);
  } catch (error) {
    next(error);
  }
};

export const moderate = async (req, res, next) => {
  try {
    const result = await adminService.moderateExplanation(req.params.id, req.body.action, req.body.notes);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const flag = async (req, res, next) => {
  try {
    const result = await adminService.flagExplanation(req.params.id, req.user._id, req.body.reason);
    res.json(result);
  } catch (error) {
    next(error);
  }
};
