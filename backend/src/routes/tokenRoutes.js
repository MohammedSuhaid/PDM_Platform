import express from 'express';
import * as tokenController from '../controllers/tokenController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/balance', tokenController.getBalance);
router.post('/transfer', tokenController.transfer);
router.post('/purchase', tokenController.purchase);
router.get('/history', tokenController.getHistory);

// Member 4 Privilege Shop Routes
router.get('/shop', tokenController.getCatalog);
router.get('/shop/mine', tokenController.getMyPrivileges);
router.post('/shop/purchase', tokenController.purchaseCatalog);

export default router;
