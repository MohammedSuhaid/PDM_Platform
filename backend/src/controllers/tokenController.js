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

export const getBalance = async (req, res, next) => {
  try {
    res.json({ balance: req.user.tokenBalance ?? 100 });
  } catch (error) {
    next(error);
  }
};

export const getCatalog = async (req, res, next) => {
  try {
    const catalog = await tokenService.getShopCatalog();
    res.json({ catalog });
  } catch (error) {
    next(error);
  }
};

export const getMyPrivileges = async (req, res, next) => {
  try {
    const privileges = await tokenService.getMyPrivileges(req.user._id);
    res.json({ privileges });
  } catch (error) {
    next(error);
  }
};

export const purchaseCatalog = async (req, res, next) => {
  try {
    const { privilegeId } = req.body;
    if (!privilegeId) return res.status(400).json({ error: 'privilegeId is required' });
    const result = await tokenService.buyCatalogPrivilege(req.user._id, privilegeId);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};
