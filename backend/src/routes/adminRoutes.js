import express from 'express';
import * as adminController from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/flag/:id', adminController.flag);
router.get('/moderation-queue', adminOnly, adminController.getQueue);
router.put('/moderate/:id', adminOnly, adminController.moderate);

export default router;
