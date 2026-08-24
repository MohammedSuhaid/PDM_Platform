import Exam from '../models/Exam.js';

export const createExam = async (supervisorId, data) => {
  return await Exam.create({
    ...data,
    supervisor: supervisorId,
    examinees: (data.examineeIds || []).map(id => ({ user: id, status: 'invited' }))
  });
};

export const getExams = async (userId, role) => {
  if (role === 'tutor' || role === 'admin') {
    return await Exam.find({ supervisor: userId }).populate('examinees.user', 'name email avatar');
  }
  return await Exam.find({ 'examinees.user': userId, isPublished: true }).populate('supervisor', 'name avatar');
};

export const getExamById = async (id) => {
  const exam = await Exam.findById(id).populate('supervisor examinees.user', 'name email avatar');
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
    examinee = {
      user: examineeId,
      status: 'in-progress',
      infractionCount: 0,
      infractions: [],
      answers: []
    };
    exam.examinees.push(examinee);
  }

  examinee.infractionCount = (examinee.infractionCount || 0) + 1;
  examinee.infractions.push({ type, details, timestamp: new Date() });

  if (examinee.infractionCount >= 3) {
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
    examinee = {
      user: examineeId,
      status: 'in-progress',
      infractionCount: 0,
      infractions: [],
      answers: []
    };
    exam.examinees.push(examinee);
  }

  examinee.answers = answers;
  examinee.status = (examinee.infractionCount || 0) >= 3 ? 'flagged' : 'submitted';
  examinee.submittedAt = new Date();

  // Auto-scoring for MCQ
  let totalScore = 0;
  (answers || []).forEach(ans => {
    const question = exam.questions[ans.questionIndex];
    if (question && question.correctAnswer && ans.answer === question.correctAnswer) {
      totalScore += question.points || 10;
    }
  });
  examinee.score = totalScore;

  await exam.save();
  return { score: totalScore, status: examinee.status };
};

