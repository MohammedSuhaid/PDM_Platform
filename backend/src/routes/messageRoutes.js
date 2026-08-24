import express from 'express';
import * as messageController from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// Base conversation endpoints (supports /api/conversations and /api/messages/conversations)
router.get('/', messageController.getMyConversations);
router.get('/my', messageController.getMyConversations);
router.get('/conversations/my', messageController.getMyConversations);

router.post('/', messageController.getOrCreateConversation);
router.post('/conversations', messageController.getOrCreateConversation);

router.post('/group', messageController.createGroupConversation);
router.post('/conversations/group', messageController.createGroupConversation);

router.get('/:conversationId/messages', messageController.getMessages);
router.get('/conversations/:conversationId/messages', messageController.getMessages);

router.post('/:conversationId/messages', messageController.sendMessage);
router.post('/conversations/:conversationId/messages', messageController.sendMessage);

export default router;
