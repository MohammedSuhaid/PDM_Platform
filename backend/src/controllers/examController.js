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
