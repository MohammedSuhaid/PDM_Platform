import express from 'express';
import * as postController from '../controllers/postController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { uploadMedia, uploadRateLimiter, validateUploadFilename } from '../middleware/upload.js';

const router = express.Router();

router.get('/feed', optionalAuth, postController.getFeed);
router.get('/reels', optionalAuth, postController.getReels);
router.post('/', protect, postController.createPost);
router.post('/media/upload', protect, uploadRateLimiter, validateUploadFilename, uploadMedia.single('file'), postController.uploadMediaFile);
router.post('/:id/like', protect, postController.toggleLike);
router.post('/:id/comment', protect, postController.addComment);
router.post('/:id/comments', protect, postController.addComment);
router.post('/share', protect, postController.sharePost);
router.post('/:id/share', protect, postController.sharePost);
router.get('/timeline/my', protect, postController.getMyTimeline);

export default router;
