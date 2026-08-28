import Exam from '../models/Exam.js';
import User from '../models/User.js';
import Connection from '../models/Connection.js';
import { createNotification } from './notificationService.js';
import { emitToUser } from './socketService.js';
import logger from '../utils/logger.js';

/**
 * Notifies all connected students and peers of the supervisor when an exam is launched.
 */
export const notifyConnectedPeersExamLaunched = async (exam, supervisorId) => {
  try {
    const sId = (supervisorId?._id || supervisorId).toString();
    const supervisorUser = await User.findById(sId).select('name role');

    // 1. Fetch all accepted connections for this supervisor/creator
    const connections = await Connection.find({
      status: 'accepted',
      $or: [{ requester: sId }, { recipient: sId }]
    });

    const targetUserIds = new Set();

    // Add all connected peers/students
    for (const c of connections) {
      const reqId = (c.requester?._id || c.requester).toString();
      const peerId = reqId === sId ? (c.recipient?._id || c.recipient).toString() : reqId;
      targetUserIds.add(peerId);
    }

    // Also include any explicitly invited examinees
    (exam.examinees || []).forEach(e => {
      const uId = (e.user?._id || e.user)?.toString();
      if (uId && uId !== sId) {
        targetUserIds.add(uId);
      }
    });

    // Dispatch notifications in parallel
    for (const recipientId of targetUserIds) {
      await createNotification({
        recipient: recipientId,
        sender: sId,
        type: 'exam_launched',
        title: `📝 New Exam: ${exam.title}`,
        message: `${supervisorUser?.name || 'Your mentor'} has launched an invigilated exam: "${exam.title}". Click to enter the exam room.`,
        entityId: exam._id,
        entityType: 'exam',
        url: `/exams/${exam._id}/room`
      }).catch((err) => logger.error('Error dispatching exam_launched notification:', { error: err.message }));

      // Also emit a live socket event directly
      try {
        emitToUser(recipientId, 'exam:live_notification', {
          examId: exam._id,
          title: exam.title,
          durationMinutes: exam.durationMinutes,
          creator: supervisorUser?.name || 'Mentor',
          url: `/exams/${exam._id}/room`
        });
      } catch (sockErr) {
        // Socket errors can be non-fatal
      }
    }
  } catch (err) {
    logger.error('Failed to notify connected peers of exam launch:', { error: err.message });
  }
};

export const createExam = async (supervisorId, data) => {
  const isLaunched = Boolean(data.isLaunched || data.isPublished);
  const exam = await Exam.create({
    ...data,
    supervisor: supervisorId,
    isPublished: data.isPublished !== undefined ? data.isPublished : true,
    isLaunched,
    launchedAt: isLaunched ? new Date() : undefined,
    examinees: (data.examineeIds || []).map(id => ({ user: id, status: 'invited' }))
  });

  if (isLaunched) {
    await notifyConnectedPeersExamLaunched(exam, supervisorId);
  }

  return exam;
};

export const launchExam = async (examId, supervisorId) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const sId = (supervisorId?._id || supervisorId).toString();
  if ((exam.supervisor?._id || exam.supervisor).toString() !== sId) {
    const error = new Error('Only the exam supervisor can launch this exam');
    error.statusCode = 403;
    throw error;
  }

  exam.isPublished = true;
  exam.isLaunched = true;
  exam.launchedAt = new Date();
  await exam.save();

  await notifyConnectedPeersExamLaunched(exam, supervisorId);
  return exam;
};

export const getExams = async (userId, role) => {
  if (role === 'tutor' || role === 'admin') {
    return await Exam.find({
      $or: [{ supervisor: userId }, { invigilators: userId }]
    }).populate('supervisor invigilators examinees.user', 'name email avatar');
  }
  return await Exam.find({
    isPublished: true,
    $or: [{ 'examinees.user': userId }, { examinees: { $size: 0 } }]
  }).populate('supervisor', 'name avatar');
};

export const getExamById = async (id) => {
  const exam = await Exam.findById(id).populate('supervisor invigilators examinees.user', 'name email avatar role');
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }
  return exam;
};

export const recordInfraction = async (examId, examineeId, { type = 'tab_switch', details = '' }) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  let examinee = exam.examinees.find(e => (e.user?._id || e.user)?.toString() === examineeId.toString());
  if (!examinee) {
    exam.examinees.push({
      user: examineeId,
      status: 'in-progress',
      infractionCount: 0,
      infractions: [],
      answers: []
    });
    examinee = exam.examinees[exam.examinees.length - 1];
  }

  examinee.infractionCount = (examinee.infractionCount || 0) + 1;
  examinee.infractions.push({ type, details, timestamp: new Date() });

  if (examinee.infractionCount >= 3 && examinee.status !== 'expelled') {
    examinee.status = 'flagged';
  }

  await exam.save();
  return { infractionCount: examinee.infractionCount, status: examinee.status };
};

export const submitExam = async (examId, examineeId, answers = []) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  let examinee = exam.examinees.find(e => (e.user?._id || e.user)?.toString() === examineeId.toString());
  if (!examinee) {
    exam.examinees.push({
      user: examineeId,
      status: 'in-progress',
      infractionCount: 0,
      infractions: [],
      answers: []
    });
    examinee = exam.examinees[exam.examinees.length - 1];
  }

  const answersList = Array.isArray(answers)
    ? answers
    : Object.entries(answers || {}).map(([qIdx, ans]) => ({
        questionIndex: Number(qIdx),
        answer: ans
      }));

  examinee.answers = answersList;
  if (examinee.status !== 'expelled') {
    examinee.status = (examinee.infractionCount || 0) >= 3 ? 'flagged' : 'submitted';
  }
  examinee.submittedAt = new Date();

  // Auto-scoring for MCQ questions where correctAnswer is defined
  let totalScore = 0;
  answersList.forEach((ans) => {
    const question = exam.questions[ans.questionIndex];
    if (question && question.type === 'mcq' && question.correctAnswer && ans.answer === question.correctAnswer) {
      totalScore += question.points || 10;
    }
  });
  examinee.score = totalScore;

  await exam.save();
  return { score: totalScore, status: examinee.status };
};

export const inviteExaminees = async (examId, supervisorId, studentIds = []) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const sId = (supervisorId?._id || supervisorId).toString();
  if ((exam.supervisor?._id || exam.supervisor).toString() !== sId) {
    const error = new Error('Only the exam supervisor can invite candidates');
    error.statusCode = 403;
    throw error;
  }

  const existingIds = new Set(exam.examinees.map(e => (e.user?._id || e.user).toString()));
  for (const sId of studentIds) {
    if (sId && !existingIds.has(sId.toString())) {
      exam.examinees.push({
        user: sId,
        status: 'invited',
        infractionCount: 0,
        infractions: [],
        answers: []
      });
      existingIds.add(sId.toString());
    }
  }

  await exam.save();
  return await Exam.findById(examId).populate('supervisor examinees.user', 'name email avatar');
};

/**
 * Storage and viewing of submitted exam scripts (exclusive to exam creator and assigned invigilators).
 */
export const getExamSubmissions = async (examId, requesterId) => {
  const exam = await Exam.findById(examId)
    .populate('supervisor', 'name email avatar')
    .populate('invigilators', 'name email avatar')
    .populate('examinees.user', 'name email avatar role')
    .populate('examinees.gradedBy', 'name email avatar');

  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const reqId = (requesterId?._id || requesterId).toString();
  const isSupervisor = (exam.supervisor?._id || exam.supervisor).toString() === reqId;
  const isInvigilator = (exam.invigilators || []).some(inv => (inv?._id || inv).toString() === reqId);

  if (!isSupervisor && !isInvigilator) {
    const error = new Error('Access denied. Only the exam creator and assigned invigilators can access submitted scripts.');
    error.statusCode = 403;
    throw error;
  }

  return {
    examId: exam._id,
    title: exam.title,
    description: exam.description,
    durationMinutes: exam.durationMinutes,
    questions: exam.questions,
    totalPoints: exam.questions.reduce((sum, q) => sum + (q.points || 10), 0),
    invigilators: exam.invigilators,
    submissions: exam.examinees.filter(e => e.status === 'submitted' || e.status === 'flagged' || e.status === 'graded' || e.status === 'expelled')
  };
};

/**
 * Grading submitted candidate scripts by exam creator or invigilator.
 */
export const gradeSubmission = async (examId, examineeUserId, graderId, { grade, feedback }) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const gId = (graderId?._id || graderId).toString();
  const isSupervisor = (exam.supervisor?._id || exam.supervisor).toString() === gId;
  const isInvigilator = (exam.invigilators || []).some(inv => (inv?._id || inv).toString() === gId);

  if (!isSupervisor && !isInvigilator) {
    const error = new Error('Only the exam creator or an invigilator can grade submissions');
    error.statusCode = 403;
    throw error;
  }

  const targetId = (examineeUserId?._id || examineeUserId).toString();
  const examinee = exam.examinees.find(e => (e.user?._id || e.user)?.toString() === targetId);

  if (!examinee) {
    const error = new Error('Examinee submission not found');
    error.statusCode = 404;
    throw error;
  }

  examinee.grade = Number(grade);
  examinee.feedback = feedback || '';
  examinee.status = 'graded';
  examinee.gradedAt = new Date();
  examinee.gradedBy = gId;

  await exam.save();

  // Notify candidate of graded script
  createNotification({
    recipient: targetId,
    sender: gId,
    type: 'exam_graded',
    title: `Graded: ${exam.title}`,
    message: `Your exam script for "${exam.title}" has been graded: ${grade} pts. Feedback: ${feedback || 'None'}`,
    entityId: exam._id,
    entityType: 'exam',
    url: `/exams/${exam._id}/room`
  }).catch(() => {});

  return examinee;
};

/**
 * Assigns an invigilator role to a user for an exam.
 */
export const assignInvigilator = async (examId, supervisorId, targetUserId) => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const sId = (supervisorId?._id || supervisorId).toString();
  if ((exam.supervisor?._id || exam.supervisor).toString() !== sId) {
    const error = new Error('Only the exam creator can assign invigilators');
    error.statusCode = 403;
    throw error;
  }

  const tId = (targetUserId?._id || targetUserId).toString();
  if (!exam.invigilators) exam.invigilators = [];
  const exists = exam.invigilators.some(inv => (inv?._id || inv).toString() === tId);
  if (!exists) {
    exam.invigilators.push(tId);
    await exam.save();
  }

  createNotification({
    recipient: tId,
    sender: sId,
    type: 'invigilator_assigned',
    title: `🛡️ Assigned Invigilator: ${exam.title}`,
    message: `You were assigned as an Invigilator for exam "${exam.title}".`,
    entityId: exam._id,
    entityType: 'exam',
    url: `/exams/${exam._id}/proctor`
  }).catch(() => {});

  return await Exam.findById(examId).populate('invigilators', 'name email avatar');
};

/**
 * Expels an examinee from the exam room.
 */
export const expelExaminee = async (examId, proctorId, examineeUserId, reason = 'Violation of exam rules') => {
  const exam = await Exam.findById(examId);
  if (!exam) {
    const error = new Error('Exam not found');
    error.statusCode = 404;
    throw error;
  }

  const targetId = (examineeUserId?._id || examineeUserId).toString();
  let examinee = exam.examinees.find(e => (e.user?._id || e.user)?.toString() === targetId);

  if (!examinee) {
    exam.examinees.push({
      user: targetId,
      status: 'expelled',
      infractionCount: 3,
      infractions: [{ type: 'expelled', details: reason, timestamp: new Date() }]
    });
  } else {
    examinee.status = 'expelled';
    examinee.infractions.push({ type: 'expelled', details: reason, timestamp: new Date() });
  }

  await exam.save();
  return { status: 'expelled', targetId, reason };
};
