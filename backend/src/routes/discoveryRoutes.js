import express from 'express';
import { getFeed } from '../controllers/discoveryController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/feed', protect, getFeed);

export default router;
