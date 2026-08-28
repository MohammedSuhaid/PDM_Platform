import mongoose from 'mongoose';
import Connection from '../models/Connection.js';
import User from '../models/User.js';
import { createNotification } from './notificationService.js';
import logger from '../utils/logger.js';

/**
 * Sends a connection request. Handles auto-accept when recipient has already sent a pending request.
 */
export const request = async (requesterId, recipientId, role = 'peer', message = '') => {
  if (!recipientId) {
    const error = new Error('Recipient is required');
    error.status = 400;
    error.statusCode = 400;
    throw error;
  }

  const reqIdStr = requesterId._id ? requesterId._id.toString() : requesterId.toString();
  const recIdStr = recipientId._id ? recipientId._id.toString() : recipientId.toString();

  if (reqIdStr === recIdStr) {
    const error = new Error('cannot_self_connect');
    error.status = 400;
    error.statusCode = 400;
    throw error;
  }

  // Check if reverse pending connection exists (mutual ping-pong)
  const reversePending = await Connection.findOne({
    requester: recIdStr,
    recipient: reqIdStr,
    status: 'pending'
  });

  if (reversePending) {
    reversePending.status = 'accepted';
    reversePending.respondedAt = new Date();
    await reversePending.save();

    // Notify original requester that request was auto-accepted
    User.findById(reqIdStr).select('name').then((actor) => {
      createNotification({
        recipient: recIdStr,
        sender: reqIdStr,
        type: 'connection_accepted',
        title: 'Connection Accepted',
        message: `${actor?.name || 'Someone'} connected with you.`,
        entityId: reversePending._id,
        entityType: 'connection',
        url: '/network'
      }).catch((err) => logger.error('Error creating connection_accepted notification:', { error: err.message }));
    }).catch(() => {});

    return { ...reversePending.toObject(), auto: true, status: 'accepted' };
  }

  // Check if existing connection exists
  const existing = await Connection.findOne({
    $or: [
      { requester: reqIdStr, recipient: recIdStr },
      { requester: recIdStr, recipient: reqIdStr }
    ]
  });

  if (existing) {
    if (existing.status === 'accepted') {
      return existing;
    }
    if (existing.status === 'pending' && existing.requester.toString() === reqIdStr) {
      return existing;
    }
    existing.status = 'pending';
    existing.requester = reqIdStr;
    existing.recipient = recIdStr;
    existing.requesterRole = role || 'peer';
    existing.relationshipRole = role || 'Peer';
    existing.message = message;
    existing.createdAt = new Date();
    await existing.save();
    return existing;
  }

  const newConn = await Connection.create({
    requester: reqIdStr,
    recipient: recIdStr,
    requesterRole: role || 'peer',
    relationshipRole: role || 'Peer',
    status: 'pending',
    message
  });

  // Notify recipient of new incoming connection request
  User.findById(reqIdStr).select('name').then((requester) => {
    createNotification({
      recipient: recIdStr,
      sender: reqIdStr,
      type: 'connection_request',
      title: 'Connection Request',
      message: `${requester?.name || 'Someone'} sent you a connection request.`,
      entityId: newConn._id,
      entityType: 'connection',
      url: '/network'
    }).catch((err) => logger.error('Error creating connection_request notification:', { error: err.message }));
  }).catch(() => {});

  return newConn;
};

export const sendConnectionRequest = request;

/**
 * Accepts an incoming connection request.
 */
export const accept = async (recipientId, requesterIdOrConnectionId) => {
  const recIdStr = recipientId._id ? recipientId._id.toString() : recipientId.toString();
  const reqTarget = requesterIdOrConnectionId._id ? requesterIdOrConnectionId._id.toString() : requesterIdOrConnectionId.toString();

  let connection = null;

  // Try finding by connection _id first if valid ObjectId
  if (mongoose.Types.ObjectId.isValid(reqTarget)) {
    connection = await Connection.findOne({
      _id: reqTarget,
      recipient: recIdStr
    });
  }

  // Fallback: find by requester and recipient
  if (!connection) {
    connection = await Connection.findOne({
      requester: reqTarget,
      recipient: recIdStr
    });
  }

  if (!connection) {
    const error = new Error('Connection request not found');
    error.status = 404;
    error.statusCode = 404;
    throw error;
  }

  connection.status = 'accepted';
  connection.respondedAt = new Date();
  await connection.save();

  // Notify requester that their connection request was accepted
  User.findById(recIdStr).select('name').then((recipient) => {
    createNotification({
      recipient: connection.requester,
      sender: recIdStr,
      type: 'connection_accepted',
      title: 'Connection Accepted',
      message: `${recipient?.name || 'Someone'} accepted your connection request.`,
      entityId: connection._id,
      entityType: 'connection',
      url: '/network'
    }).catch((err) => logger.error('Error creating connection_accepted notification:', { error: err.message }));
  }).catch(() => {});

  return connection;
};

/**
 * Rejects an incoming connection request.
 */
export const reject = async (recipientId, requesterIdOrConnectionId) => {
  const recIdStr = recipientId._id ? recipientId._id.toString() : recipientId.toString();
  const reqTarget = requesterIdOrConnectionId._id ? requesterIdOrConnectionId._id.toString() : requesterIdOrConnectionId.toString();

  let connection = null;
  if (mongoose.Types.ObjectId.isValid(reqTarget)) {
    connection = await Connection.findOne({
      _id: reqTarget,
      recipient: recIdStr
    });
  }

  if (!connection) {
    connection = await Connection.findOne({
      requester: reqTarget,
      recipient: recIdStr
    });
  }

  if (!connection) {
    const error = new Error('Connection request not found');
    error.status = 404;
    error.statusCode = 404;
    throw error;
  }

  connection.status = 'rejected';
  connection.respondedAt = new Date();
  await connection.save();
  return connection;
};

export const respondRequest = async (userId, connectionId, acceptParam = true) => {
  const isAccepted = acceptParam === true || acceptParam === 'accepted' || acceptParam === 'accept';
  if (isAccepted) {
    return await accept(userId, connectionId);
  } else {
    const isDeclined = acceptParam === 'declined' || acceptParam === 'decline' || acceptParam === false;
    const res = await reject(userId, connectionId);
    if (isDeclined) {
      res.status = 'declined';
      await res.save();
    }
    return res;
  }
};

/**
 * Removes an existing connection or pending request.
 */
export const remove = async (userId, targetUserId) => {
  const u1 = userId._id ? userId._id.toString() : userId.toString();
  const u2 = targetUserId._id ? targetUserId._id.toString() : targetUserId.toString();

  await Connection.deleteMany({
    $or: [
      { requester: u1, recipient: u2 },
      { requester: u2, recipient: u1 }
    ]
  });
};

/**
 * Checks if two users are actively connected with 'accepted' status.
 */
export const isConnected = async (userA, userB) => {
  if (!userA || !userB) return false;
  const a = userA._id ? userA._id.toString() : userA.toString();
  const b = userB._id ? userB._id.toString() : userB.toString();
  if (a === b) return true;

  const exists = await Connection.exists({
    status: 'accepted',
    $or: [
      { requester: a, recipient: b },
      { requester: b, recipient: a }
    ]
  });

  return Boolean(exists);
};

export const listMine = async (userId) => {
  const uid = userId._id ? userId._id.toString() : userId.toString();
  const connections = await Connection.find({
    $or: [{ requester: uid }, { recipient: uid }]
  }).populate('requester recipient', 'name avatar email role reputation skillsTeach skillsLearn');

  return {
    accepted: connections.filter(c => c.status === 'accepted' && c.recipient && c.requester),
    pendingReceived: connections.filter(c => c.status === 'pending' && c.recipient?._id?.toString() === uid),
    pendingSent: connections.filter(c => c.status === 'pending' && c.requester?._id?.toString() === uid)
  };
};

export const getUserConnections = listMine;

export const listPending = async (userId) => {
  const uid = userId._id ? userId._id.toString() : userId.toString();
  return await Connection.find({
    recipient: uid,
    status: 'pending'
  }).populate('requester', 'name avatar email role reputation skillsTeach skillsLearn');
};

export const getSuggestedConnections = async (userId, limit = 5) => {
  const uid = userId._id ? userId._id.toString() : userId.toString();
  const user = await User.findById(uid);
  if (!user) return [];

  const existingConnections = await Connection.find({
    $or: [{ requester: uid }, { recipient: uid }]
  });

  const connectedUserIds = [
    uid,
    ...existingConnections.map(c => c.requester.toString()),
    ...existingConnections.map(c => c.recipient.toString())
  ];

  const userRole = user.role || (user.roles && user.roles[0]) || 'student';
  const targetRole = (userRole === 'tutor') ? 'student' : 'tutor';

  // Primary preference: inverse role (tutor -> student, student -> tutor)
  const prioritized = await User.find({
    _id: { $nin: connectedUserIds },
    role: { $ne: 'admin' },
    $or: [{ role: targetRole }, { roles: targetRole }]
  }).select('name avatar bio role roles skillsTeach skillsLearn reputation').limit(limit);

  if (prioritized.length >= limit) {
    return prioritized;
  }

  // Fallback fill to reach limit
  const needed = limit - prioritized.length;
  const existingIds = [...connectedUserIds, ...prioritized.map(u => u._id.toString())];
  const remaining = await User.find({
    _id: { $nin: existingIds },
    role: { $ne: 'admin' }
  }).select('name avatar bio role roles skillsTeach skillsLearn reputation').limit(needed);

  return [...prioritized, ...remaining];
};

export const getStatus = async (userId, targetUserId) => {
  const u1 = userId._id ? userId._id.toString() : userId.toString();
  const u2 = targetUserId._id ? targetUserId._id.toString() : targetUserId.toString();
  if (u1 === u2) return 'self';

  const conn = await Connection.findOne({
    $or: [
      { requester: u1, recipient: u2 },
      { requester: u2, recipient: u1 }
    ]
  });

  if (!conn) return 'none';
  if (conn.status === 'accepted') return 'connected';
  if (conn.status === 'blocked') return 'blocked';
  if (conn.status === 'pending') {
    return conn.requester.toString() === u1 ? 'pending_out' : 'pending_in';
  }
  return 'none';
};
