import express from 'express';
import * as explanationController from '../controllers/explanationController.js';
import * as ratingController from '../controllers/ratingController.js';
import * as bookmarkController from '../controllers/bookmarkController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, explanationController.getAll);
router.post('/', protect, explanationController.create);
router.get('/bookmarks/my', protect, bookmarkController.getMyBookmarks);
router.get('/ratings/my', protect, ratingController.getMyRatings);
router.post('/:explanationId/bookmark', protect, bookmarkController.toggle);
router.post('/:explanationId/rate', protect, ratingController.rate);
router.post('/:id/rate', protect, ratingController.rate);
router.get('/:explanationId/ratings', optionalAuth, ratingController.getRatings);
router.get('/:id', optionalAuth, explanationController.getById);
router.get('/:id/summary', optionalAuth, explanationController.getSummary);
router.get('/:id/quiz', optionalAuth, explanationController.getQuiz);
router.put('/:id', protect, explanationController.update);
router.delete('/:id', protect, explanationController.remove);

export default router;
