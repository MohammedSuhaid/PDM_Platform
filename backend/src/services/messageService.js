import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import TutoringSession from '../models/TutoringSession.js';
import { isConnected } from './connectionService.js';

export const getOrCreateConversation = async (userA, userB, options = {}) => {
  if (!userB) {
    const error = new Error('Recipient ID required');
    error.status = 400;
    error.statusCode = 400;
    throw error;
  }

  const uA = userA._id ? userA._id.toString() : userA.toString();
  const uB = userB._id ? userB._id.toString() : userB.toString();

  // Check connection status or existing tutoring session when checkConnection is true
  if (options.checkConnection === true) {
    const connected = await isConnected(uA, uB);
    if (!connected) {
      const hasSession = await TutoringSession.exists({
        $or: [
          { tutor: uA, learner: uB },
          { tutor: uB, learner: uA }
        ]
      });

      if (!hasSession) {
        const error = new Error('not_connected');
        error.status = 403;
        error.statusCode = 403;
        throw error;
      }
    }
  }

  let conv = await Conversation.findOne({
    isGroup: false,
    participants: { $all: [uA, uB], $size: 2 }
  }).populate('participants', 'name avatar email role');

  if (!conv) {
    conv = await Conversation.create({
      participants: [uA, uB],
      isGroup: false
    });
    await conv.populate('participants', 'name avatar email role');
  }

  return conv;
};

export const ensureConversation = async (userA, userB, options = {}) => {
  return await getOrCreateConversation(userA, userB, { checkConnection: true, ...options });
};

export const createGroupConversation = async (creatorId, participantIds, groupName) => {
  const allParticipants = Array.from(new Set([creatorId.toString(), ...participantIds.map(p => p.toString())]));
  const conv = await Conversation.create({
    participants: allParticipants,
    isGroup: true,
    groupName: groupName || 'Group Study Session',
    groupAdmin: creatorId
  });

  return await conv.populate('participants', 'name avatar email role');
};

export const sendMessage = async (conversationId, senderId, text) => {
  const message = await Message.create({
    conversation: conversationId,
    sender: senderId,
    text,
    readBy: [senderId]
  });

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: text,
    lastMessageAt: new Date()
  });

  return await message.populate('sender', 'name avatar');
};

export const getConversationMessages = async (conversationId) => {
  return await Message.find({ conversation: conversationId })
    .populate('sender', 'name avatar')
    .sort({ createdAt: 1 });
};

export const getUserConversations = async (userId) => {
  return await Conversation.find({ participants: userId })
    .populate('participants', 'name avatar role')
    .sort({ lastMessageAt: -1 });
};
