import * as explanationService from '../services/explanationService.js';

export const create = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: 'Title and content are required' });
    }
    const explanation = await explanationService.createExplanation(req.user._id, req.body);
    res.status(201).json(explanation);
  } catch (error) {
    next(error);
  }
};

export const getAll = async (req, res, next) => {
  try {
    const result = await explanationService.getExplanations(req.query, req.user?._id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const explanation = await explanationService.getExplanationById(req.params.id);
    res.json(explanation);
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const explanation = await explanationService.updateExplanation(req.params.id, req.user._id, req.body);
    res.json(explanation);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    const result = await explanationService.deleteExplanation(req.params.id, req.user._id, req.user.role);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const summary = await explanationService.summarizeExplanation(req.params.id);
    res.json(summary);
  } catch (error) {
    next(error);
  }
};

export const getQuiz = async (req, res, next) => {
  try {
    const quiz = await explanationService.generatePracticeQuiz(req.params.id);
    res.json(quiz);
  } catch (error) {
    next(error);
  }
};

