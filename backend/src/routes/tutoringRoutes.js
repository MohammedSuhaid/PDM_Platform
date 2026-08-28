import express from 'express';
import * as tutoringController from '../controllers/tutoringController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/matches', tutoringController.getMatches);
router.get('/availability', tutoringController.getAvailability);
router.put('/availability', tutoringController.toggleAvailability);
router.post('/request', tutoringController.requestSession);
router.put('/sessions/:id/status', tutoringController.updateStatus);
router.post('/sessions/:id/invite', tutoringController.inviteStudents);
router.post('/sessions/:id/rate', tutoringController.rateSession);
router.get('/sessions', tutoringController.getMySessions);
router.get('/sessions/my', tutoringController.getMySessions);
router.post('/sessions/:sessionId/joint-explanation', tutoringController.createJoint);

export default router;
