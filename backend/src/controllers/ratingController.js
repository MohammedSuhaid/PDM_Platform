import * as ratingService from '../services/ratingService.js';
import Rating from '../models/Rating.js';

export const rate = async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      explanationId: req.params.explanationId || req.params.id || req.body.explanationId
    };
    const result = await ratingService.submitRating(req.user._id, payload);
    res.json({
      rating: result.rating,
      explanationSummary: result.explanationSummary,
      averageRating: result.explanationSummary?.averageRating ?? result.rating?.overallScore ?? 5,
      ratingCount: result.explanationSummary?.ratingCount ?? 1
    });
  } catch (error) {
    next(error);
  }
};

export const getRatings = async (req, res, next) => {
  try {
    const ratings = await ratingService.getExplanationRatings(req.params.explanationId);
    res.json(ratings);
  } catch (error) {
    next(error);
  }
};

export const getMyRatings = async (req, res, next) => {
  try {
    const ratings = await Rating.find({ user: req.user._id })
      .select('explanation overallScore rubricScores feedback createdAt')
      .lean();
    res.json(ratings);
  } catch (error) {
    next(error);
  }
};
