import TutoringSession from '../models/TutoringSession.js';
import User from '../models/User.js';
import SkillPointTransaction from '../models/SkillPointTransaction.js';
import Explanation from '../models/Explanation.js';

export const findMatches = async (learnerId, skill) => {
  const learner = await User.findById(learnerId);
  if (!learner) {
    const error = new Error('Learner not found');
    error.statusCode = 404;
    throw error;
  }

  const tutors = await User.find({
    _id: { $ne: learnerId },
    skillsTeach: { $regex: new RegExp(skill, 'i') }
  });

  return tutors.map(tutor => {
    let score = 50;
    if (tutor.reputation?.elo) score += (tutor.reputation.elo - 1200) / 10;
    const hasMutual = tutor.skillsLearn?.some(s => learner.skillsTeach?.includes(s));
    if (hasMutual) score += 30;

    return {
      tutor: {
        _id: tutor._id,
        name: tutor.name,
        avatar: tutor.avatar,
        reputation: tutor.reputation,
        skillsTeach: tutor.skillsTeach,
        skillsLearn: tutor.skillsLearn
      },
      matchScore: Math.min(100, Math.max(0, Math.round(score))),
      isMutualSwap: Boolean(hasMutual)
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
};

export const requestSession = async (learnerId, { tutorId, skill, scheduledTime, durationMinutes = 60 }) => {
  const tutor = await User.findById(tutorId);
  if (!tutor) {
    const error = new Error('Tutor not found');
    error.statusCode = 404;
    throw error;
  }

  return await TutoringSession.create({
    tutor: tutorId,
    learner: learnerId,
    skill,
    scheduledTime: new Date(scheduledTime),
    durationMinutes,
    status: 'requested'
  });
};

export const updateSessionStatus = async (sessionId, userId, status) => {
  const session = await TutoringSession.findById(sessionId);
  if (!session) {
    const error = new Error('Session not found');
    error.statusCode = 404;
    throw error;
  }

  session.status = status;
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
  return session;
};

export const getUserSessions = async (userId) => {
  return await TutoringSession.find({
    $or: [{ tutor: userId }, { learner: userId }]
  }).populate('tutor learner', 'name avatar email reputation')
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
