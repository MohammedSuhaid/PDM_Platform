import * as tokenService from '../services/tokenService.js';

export const transfer = async (req, res, next) => {
  try {
    const result = await tokenService.transferTokens(req.user._id, req.body);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const purchase = async (req, res, next) => {
  try {
    const result = await tokenService.purchasePrivilege(req.user._id, req.body.privilegeName, req.body.cost);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (req, res, next) => {
  try {
    const history = await tokenService.getTransactionHistory(req.user._id);
    res.json(history);
  } catch (error) {
    next(error);
  }
};
