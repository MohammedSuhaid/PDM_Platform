import * as ratingService from '../services/ratingService.js';

export const rate = async (req, res, next) => {
  try {
    const result = await ratingService.submitRating(req.user._id, req.body);
    res.json(result);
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
