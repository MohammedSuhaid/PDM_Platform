import express from 'express';
import * as connectionController from '../controllers/connectionController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', connectionController.request);
router.post('/request', connectionController.request);

router.get('/', connectionController.listMine);
router.get('/my', connectionController.listMine);
router.get('/pending', connectionController.listPending);
router.get('/suggestions', connectionController.getSuggestions);
router.get('/status/:userId', connectionController.getStatus);

router.post('/:userId/accept', connectionController.accept);
router.put('/:userId/accept', connectionController.accept);

router.post('/:userId/reject', connectionController.reject);
router.put('/:userId/reject', connectionController.reject);

router.put('/respond/:id', connectionController.respond);
router.put('/:id/respond', connectionController.respond);

router.delete('/:userId', connectionController.remove);

export default router;
