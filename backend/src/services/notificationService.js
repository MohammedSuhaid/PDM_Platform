import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { emitToUser, getSocketInstance } from './socketService.js';
import logger from '../utils/logger.js';

/**
 * Creates and persists a notification, then dispatches it in real-time via Socket.io.
 */
export const createNotification = async ({
  recipient,
  sender = null,
  type,
  title,
  message,
  entityId = null,
  entityType = 'system',
  url = '/'
}) => {
  try {
    if (!recipient || mongoose.connection.readyState !== 1) return null;

    const recipientIdStr = recipient._id ? recipient._id.toString() : recipient.toString();
    const senderIdStr = sender ? (sender._id ? sender._id.toString() : sender.toString()) : null;

    // Suppress self-notifications (e.g., liking or commenting on one's own post)
    if (senderIdStr && recipientIdStr === senderIdStr) {
      return null;
    }

    const notification = await Notification.create({
      recipient: recipientIdStr,
      sender: senderIdStr,
      type,
      title,
      message,
      entityId,
      entityType,
      url,
      read: false,
      createdAt: new Date()
    });

    const populated = await Notification.findById(notification._id)
      .populate('sender', 'name avatar role');

    // Real-Time WebSocket Emission
    emitToUser(recipientIdStr, 'notification', populated);

    return populated;
  } catch (err) {
    logger.error('Error creating notification:', { error: err.message, stack: err.stack });
    return null;
  }
};

/**
 * Retrieves paginated notifications and total unread count for a user.
 */
export const getUserNotifications = async (userId, { page = 1, limit = 20, unreadOnly = false } = {}) => {
  const recipientIdStr = userId._id ? userId._id.toString() : userId.toString();
  const query = { recipient: recipientIdStr };

  if (unreadOnly) {
    query.read = false;
  }

  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (p - 1) * l;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .populate('sender', 'name avatar role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l)
      .lean(),
    Notification.countDocuments(query),
    Notification.countDocuments({ recipient: recipientIdStr, read: false })
  ]);

  return {
    notifications,
    total,
    unreadCount,
    page: p,
    totalPages: Math.ceil(total / l) || 1
  };
};

/**
 * Returns total unread notification count for badge counter.
 */
export const getUnreadCount = async (userId) => {
  const recipientIdStr = userId._id ? userId._id.toString() : userId.toString();
  return await Notification.countDocuments({ recipient: recipientIdStr, read: false });
};

/**
 * Marks a single notification as read.
 */
export const markAsRead = async (userId, notificationId) => {
  const recipientIdStr = userId._id ? userId._id.toString() : userId.toString();
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: recipientIdStr },
    { $set: { read: true } },
    { new: true }
  ).populate('sender', 'name avatar role');

  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  return notification;
};

/**
 * Marks all unread notifications for a user as read.
 */
export const markAllAsRead = async (userId) => {
  const recipientIdStr = userId._id ? userId._id.toString() : userId.toString();
  const result = await Notification.updateMany(
    { recipient: recipientIdStr, read: false },
    { $set: { read: true } }
  );

  return { modifiedCount: result.modifiedCount };
};

/**
 * Deletes a notification.
 */
export const deleteNotification = async (userId, notificationId) => {
  const recipientIdStr = userId._id ? userId._id.toString() : userId.toString();
  const result = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: recipientIdStr
  });

  if (!result) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  return { success: true, id: notificationId };
};

/**
 * Broadcasts a platform-wide system update to all active users.
 */
export const createSystemBroadcast = async ({
  title,
  message,
  url = '/',
  entityId = null
}) => {
  try {
    const users = await User.find({}, '_id').lean();
    if (!users.length) return { sentCount: 0 };

    const docs = users.map(u => ({
      recipient: u._id,
      sender: null,
      type: 'system_update',
      title: title || 'System Update',
      message: message || 'A new system update is available.',
      url,
      entityId,
      entityType: 'system',
      read: false,
      createdAt: new Date()
    }));

    await Notification.insertMany(docs);

    // Global Socket.io Broadcast
    const io = getSocketInstance();
    if (io) {
      io.emit('notification', {
        id: Date.now().toString(),
        type: 'system_update',
        title: title || 'System Update',
        message: message || 'A new system update is available.',
        url,
        createdAt: new Date().toISOString(),
        read: false
      });
    }

    return { sentCount: docs.length };
  } catch (err) {
    logger.error('Error broadcasting system notification:', { error: err.message });
    throw err;
  }
};
