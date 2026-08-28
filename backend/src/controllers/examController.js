import * as examService from '../services/examService.js';

export const create = async (req, res, next) => {
  try {
    const exam = await examService.createExam(req.user._id, req.body);
    res.status(201).json(exam);
  } catch (error) {
    next(error);
  }
};

export const getAll = async (req, res, next) => {
  try {
    const exams = await examService.getExams(req.user._id, req.user.role);
    res.json(exams);
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const exam = await examService.getExamById(req.params.id);
    res.json(exam);
  } catch (error) {
    next(error);
  }
};

export const launch = async (req, res, next) => {
  try {
    const exam = await examService.launchExam(req.params.id, req.user._id);
    res.json({ message: 'Exam launched and connected students notified', exam });
  } catch (error) {
    next(error);
  }
};

export const logInfraction = async (req, res, next) => {
  try {
    const result = await examService.recordInfraction(req.params.id, req.user._id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const submit = async (req, res, next) => {
  try {
    const result = await examService.submitExam(req.params.id, req.user._id, req.body.answers);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const invite = async (req, res, next) => {
  try {
    const studentIds = req.body.studentIds || (req.body.studentId ? [req.body.studentId] : []);
    const exam = await examService.inviteExaminees(req.params.id, req.user._id, studentIds);
    res.json(exam);
  } catch (error) {
    next(error);
  }
};

export const getSubmissions = async (req, res, next) => {
  try {
    const data = await examService.getExamSubmissions(req.params.id, req.user._id);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const grade = async (req, res, next) => {
  try {
    const { examineeId } = req.params;
    const { grade, feedback } = req.body;
    const result = await examService.gradeSubmission(req.params.id, examineeId, req.user._id, { grade, feedback });
    res.json({ message: 'Submission graded successfully', result });
  } catch (error) {
    next(error);
  }
};

export const assignInvigilator = async (req, res, next) => {
  try {
    const { targetUserId } = req.body;
    const exam = await examService.assignInvigilator(req.params.id, req.user._id, targetUserId);
    res.json({ message: 'Invigilator assigned successfully', exam });
  } catch (error) {
    next(error);
  }
};

export const expel = async (req, res, next) => {
  try {
    const { examineeId } = req.params;
    const { reason } = req.body;
    const result = await examService.expelExaminee(req.params.id, req.user._id, examineeId, reason);
    res.json({ message: 'Candidate expelled from exam', result });
  } catch (error) {
    next(error);
  }
};
