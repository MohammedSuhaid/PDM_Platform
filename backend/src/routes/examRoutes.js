import express from 'express';
import * as examController from '../controllers/examController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', examController.getAll);
router.post('/', examController.create);
router.get('/:id', examController.getById);
router.post('/:id/infraction', examController.logInfraction);
router.post('/:id/submit', examController.submit);

export default router;
