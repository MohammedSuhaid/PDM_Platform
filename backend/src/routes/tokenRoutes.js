import express from 'express';
import * as tokenController from '../controllers/tokenController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/transfer', tokenController.transfer);
router.post('/purchase', tokenController.purchase);
router.get('/history', tokenController.getHistory);

export default router;
