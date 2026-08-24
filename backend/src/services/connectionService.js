import mongoose from 'mongoose';
import Connection from '../models/Connection.js';
import User from '../models/User.js';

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

  return await Connection.create({
    requester: reqIdStr,
    recipient: recIdStr,
    requesterRole: role || 'peer',
    relationshipRole: role || 'Peer',
    status: 'pending',
    message
  });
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
    accepted: connections.filter(c => c.status === 'accepted'),
    pendingReceived: connections.filter(c => c.status === 'pending' && c.recipient._id.toString() === uid),
    pendingSent: connections.filter(c => c.status === 'pending' && c.requester._id.toString() === uid)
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

  return await User.find({
    _id: { $nin: connectedUserIds },
    role: { $ne: 'admin' }
  }).select('name avatar bio role skillsTeach skillsLearn reputation').limit(limit);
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
