import express from 'express';
import * as examController from '../controllers/examController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', examController.getAll);
router.post('/', examController.create);
router.get('/:id', examController.getById);
router.post('/:id/launch', examController.launch);
router.post('/:id/infraction', examController.logInfraction);
router.post('/:id/infractions', examController.logInfraction);
router.post('/:id/invite', examController.invite);
router.post('/:id/submit', examController.submit);

// Submission scripts storage & grading (Creator / Invigilator exclusive)
router.get('/:id/submissions', examController.getSubmissions);
router.post('/:id/submissions/:examineeId/grade', examController.grade);

// Invigilator roles & Candidate management
router.post('/:id/invigilators', examController.assignInvigilator);
router.post('/:id/expel/:examineeId', examController.expel);

export default router;
