import * as messageService from '../services/messageService.js';

export const getOrCreateConversation = async (req, res, next) => {
  try {
    const conv = await messageService.ensureConversation(req.user._id, req.body.recipientId);
    res.json(conv);
  } catch (error) {
    next(error);
  }
};

export const createGroupConversation = async (req, res, next) => {
  try {
    const conv = await messageService.createGroupConversation(
      req.user._id,
      req.body.participantIds || [],
      req.body.groupName
    );
    res.status(201).json(conv);
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const message = await messageService.sendMessage(
      req.params.conversationId,
      req.user._id,
      req.body.text
    );
    res.status(201).json(message);
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const messages = await messageService.getConversationMessages(req.params.conversationId);
    res.json(messages);
  } catch (error) {
    next(error);
  }
};

export const getMyConversations = async (req, res, next) => {
  try {
    const conversations = await messageService.getUserConversations(req.user._id);
    res.json(conversations);
  } catch (error) {
    next(error);
  }
};
