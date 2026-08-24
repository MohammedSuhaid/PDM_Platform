import express from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/metrics', analyticsController.getMetrics);
router.get('/export-gdpr', analyticsController.exportGDPR);

export default router;
