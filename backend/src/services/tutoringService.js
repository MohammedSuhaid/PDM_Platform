import TutoringSession from '../models/TutoringSession.js';
import User from '../models/User.js';
import SkillPointTransaction from '../models/SkillPointTransaction.js';
import Explanation from '../models/Explanation.js';
import { createNotification } from './notificationService.js';
import logger from '../utils/logger.js';

export const findMatches = async (learnerId, skill) => {
  const learner = await User.findById(learnerId);
  if (!learner) {
    const error = new Error('Learner not found');
    error.statusCode = 404;
    throw error;
  }

  const query = { _id: { $ne: learnerId } };
  if (skill && skill.trim()) {
    const reg = new RegExp(skill.trim(), 'i');
    query.$or = [
      { skillsTeach: reg },
      { skillsLearn: reg },
      { bio: reg },
      { name: reg }
    ];
  } else {
    query.$or = [
      { role: 'tutor' },
      { roles: 'tutor' },
      { skillsTeach: { $exists: true, $not: { $size: 0 } } }
    ];
  }

  const tutors = await User.find(query);

  return tutors.map(tutor => {
    let score = 50;
    if (tutor.reputation?.elo) score += (tutor.reputation.elo - 1200) / 10;
    const hasMutual = (tutor.skillsLearn || []).some(s => (learner.skillsTeach || []).includes(s));
    if (hasMutual) score += 30;

    return {
      tutor: {
        _id: tutor._id,
        name: tutor.name,
        avatar: tutor.avatar,
        reputation: tutor.reputation,
        skillsTeach: tutor.skillsTeach,
        skillsLearn: tutor.skillsLearn,
        isAcceptingSessions: tutor.isAcceptingSessions !== false
      },
      matchScore: Math.min(100, Math.max(0, Math.round(score))),
      isMutualSwap: Boolean(hasMutual)
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
};

export const setTutorSessionAvailability = async (userId, isAcceptingSessions) => {
  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }
  user.isAcceptingSessions = isAcceptingSessions !== undefined ? Boolean(isAcceptingSessions) : !user.isAcceptingSessions;
  await user.save();
  return { isAcceptingSessions: user.isAcceptingSessions };
};

export const requestSession = async (learnerId, { tutorId, tutor: tutorParam, studentId, skill, scheduledTime, durationMinutes = 60, status = 'pending' }) => {
  const resolvedTutorId = tutorId || tutorParam;
  const resolvedLearnerId = studentId || learnerId;

  if (String(resolvedLearnerId) === String(resolvedTutorId)) {
    const error = new Error('You cannot request a tutoring session with yourself');
    error.statusCode = 400;
    throw error;
  }

  const tutor = await User.findById(resolvedTutorId);
  if (!tutor) {
    const error = new Error('Tutor not found');
    error.statusCode = 404;
    throw error;
  }

  if (tutor.isAcceptingSessions === false) {
    const error = new Error('This tutor is currently not taking 1-on-1 session requests. Please check back later.');
    error.statusCode = 400;
    throw error;
  }

  // Rate-limiting: Only 1 recorded session request per student per tutor per day to prevent overhead
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const existingRequestToday = await TutoringSession.findOne({
    learner: resolvedLearnerId,
    tutor: resolvedTutorId,
    createdAt: { $gte: oneDayAgo }
  });

  if (existingRequestToday) {
    const error = new Error('You have already submitted a session request to this tutor today. Only 1 request per tutor is allowed per day to prevent request overhead.');
    error.statusCode = 400;
    throw error;
  }

  const newSession = await TutoringSession.create({
    tutor: resolvedTutorId,
    learner: resolvedLearnerId,
    skill: skill || 'General Mentorship',
    scheduledTime: scheduledTime ? new Date(scheduledTime) : new Date(Date.now() + 86400000),
    durationMinutes,
    status: status || 'pending'
  });

  // Notify tutor of incoming 1-on-1 session request
  User.findById(resolvedLearnerId).select('name').then((learner) => {
    createNotification({
      recipient: resolvedTutorId,
      sender: resolvedLearnerId,
      type: 'session_booked',
      title: 'New 1-on-1 Session Request',
      message: `${learner?.name || 'A student'} requested a 1-on-1 session for ${skill || 'General Mentorship'}.`,
      entityId: newSession._id,
      entityType: 'session',
      url: '/calendar'
    }).catch((err) => logger.error('Error creating session_booked notification:', { error: err.message }));
  }).catch(() => {});

  return newSession;
};

export const updateSessionStatus = async (sessionId, userId, status) => {
  const session = await TutoringSession.findById(sessionId);
  if (!session) {
    const error = new Error('Session not found');
    error.statusCode = 404;
    throw error;
  }

  session.status = status;
  if (!session.roomId) {
    session.roomId = `room_${session._id}`;
  }

  if (status === 'completed' && session.skillPointsTransferred === 0) {
    const cost = 20;
    const learner = await User.findById(session.learner);
    const tutor = await User.findById(session.tutor);

    if (learner && tutor && learner.tokenBalance >= cost) {
      learner.tokenBalance -= cost;
      tutor.tokenBalance += cost;
      session.skillPointsTransferred = cost;

      await learner.save();
      await tutor.save();

      const tx = new SkillPointTransaction({
        fromUser: learner._id,
        toUser: tutor._id,
        amount: cost,
        type: 'tutoring_payment',
        referenceId: session._id.toString()
      });
      tx.signature = tx.generateSignature();
      await tx.save();
    }
  }

  await session.save();

  // Notify user of session status change
  if (status === 'scheduled' || status === 'in-progress') {
    User.findById(userId).select('name').then((actor) => {
      createNotification({
        recipient: session.learner,
        sender: userId,
        type: 'session_scheduled',
        title: 'Session Confirmed',
        message: `${actor?.name || 'Your mentor'} confirmed and scheduled your 1-on-1 session for ${session.skill}.`,
        entityId: session._id,
        entityType: 'session',
        url: `/tutoring/room/${session._id}`
      }).catch((err) => logger.error('Error creating session_scheduled notification:', { error: err.message }));
    }).catch(() => {});
  } else if (status === 'completed') {
    createNotification({
      recipient: session.learner,
      sender: userId,
      type: 'session_completed',
      title: 'Session Completed',
      message: `Your 1-on-1 tutoring session for ${session.skill} is completed and settled.`,
      entityId: session._id,
      entityType: 'session',
      url: '/calendar'
    }).catch((err) => logger.error('Error creating session_completed notification:', { error: err.message }));
  } else if (status === 'cancelled') {
    const counterpart = String(userId) === String(session.tutor) ? session.learner : session.tutor;
    createNotification({
      recipient: counterpart,
      sender: userId,
      type: 'session_cancelled',
      title: 'Session Cancelled',
      message: `The 1-on-1 session for ${session.skill} was cancelled.`,
      entityId: session._id,
      entityType: 'session',
      url: '/calendar'
    }).catch((err) => logger.error('Error creating session_cancelled notification:', { error: err.message }));
  }

  return session;
};

export const inviteStudentsToSession = async (sessionId, tutorId, studentIds = []) => {
  const session = await TutoringSession.findById(sessionId);
  if (!session) {
    const error = new Error('Session not found');
    error.statusCode = 404;
    throw error;
  }

  if (session.tutor.toString() !== tutorId.toString()) {
    const error = new Error('Only the session tutor can invite students');
    error.statusCode = 403;
    throw error;
  }

  if (!session.roomId) {
    session.roomId = `room_${session._id}`;
  }

  const currentStudentIds = new Set((session.studentIds || []).map(id => id.toString()));
  if (session.learner) currentStudentIds.add(session.learner.toString());

  for (const sid of studentIds) {
    if (sid && !currentStudentIds.has(sid.toString())) {
      session.studentIds.push(sid);
      currentStudentIds.add(sid.toString());
    }
  }

  await session.save();
  return await TutoringSession.findById(sessionId).populate('tutor learner studentIds', 'name avatar email reputation');
};

export const getUserSessions = async (userId) => {
  return await TutoringSession.find({
    $or: [{ tutor: userId }, { learner: userId }, { studentIds: userId }]
  }).populate('tutor learner studentIds', 'name avatar email reputation')
    .sort({ scheduledTime: -1 });
};

export const createJointExplanation = async (sessionId, userId, { title, content, tags }) => {
  const session = await TutoringSession.findById(sessionId);
  if (!session) {
    const error = new Error('Session not found');
    error.statusCode = 404;
    throw error;
  }

  const isParticipant = [session.tutor.toString(), session.learner.toString()].includes(userId.toString());
  if (!isParticipant) {
    const error = new Error('Not a participant in this session');
    error.statusCode = 403;
    throw error;
  }

  const explanation = await Explanation.create({
    title,
    content,
    tags: tags || [session.skill],
    author: session.tutor,
    coAuthors: [session.learner]
  });

  return explanation;
};
