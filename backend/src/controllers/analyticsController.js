import * as analyticsService from '../services/analyticsService.js';

export const getMetrics = async (req, res, next) => {
  try {
    const metrics = await analyticsService.getLearnerMetrics(req.user._id);
    res.json(metrics);
  } catch (error) {
    next(error);
  }
};

export const exportGDPR = async (req, res, next) => {
  try {
    const data = await analyticsService.exportGDPRData(req.user._id);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=gdpr_export_${req.user._id}.json`);
    res.json(data);
  } catch (error) {
    next(error);
  }
};
