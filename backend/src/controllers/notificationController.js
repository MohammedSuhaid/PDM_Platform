import * as notificationService from '../services/notificationService.js';

export const getNotifications = async (req, res, next) => {
  try {
    const { page, limit, unreadOnly } = req.query;
    const result = await notificationService.getUserNotifications(req.user._id, {
      page,
      limit,
      unreadOnly: unreadOnly === 'true'
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const unreadCount = await notificationService.getUnreadCount(req.user._id);
    res.json({ unreadCount });
  } catch (error) {
    next(error);
  }
};

export const markRead = async (req, res, next) => {
  try {
    const notification = await notificationService.markAsRead(req.user._id, req.params.id);
    res.json(notification);
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    const result = await notificationService.markAllAsRead(req.user._id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const removeNotification = async (req, res, next) => {
  try {
    const result = await notificationService.deleteNotification(req.user._id, req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const broadcastSystemUpdate = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      const error = new Error('Admin authorization required to broadcast system updates');
      error.statusCode = 403;
      throw error;
    }

    const { title, message, url } = req.body;
    const result = await notificationService.createSystemBroadcast({
      title,
      message,
      url
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};
