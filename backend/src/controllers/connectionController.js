import * as connectionService from '../services/connectionService.js';
import * as socketService from '../services/socketService.js';

export const request = async (req, res, next) => {
  const { recipientId, message, role } = req.body;
  if (!recipientId) return res.status(400).json({ error: 'recipient_required', message: 'recipientId is required' });
  if (String(req.user._id) === String(recipientId)) {
    return res.status(400).json({ error: 'cannot_self_connect', message: 'Cannot connect to yourself' });
  }

  try {
    const out = await connectionService.request(req.user._id, recipientId, role, message);
    if (out.auto) {
      socketService.emitToUser(recipientId, 'connection:accepted', { by: String(req.user._id) });
      socketService.emitToUser(req.user._id, 'connection:accepted', { by: String(recipientId) });
    } else {
      socketService.emitToUser(recipientId, 'connection:request', { from: String(req.user._id) });
    }
    res.status(201).json(out);
  } catch (e) {
    if (e.status || e.statusCode) {
      return res.status(e.status || e.statusCode).json({ error: e.message });
    }
    next(e);
  }
};

export const sendRequest = request;

export const accept = async (req, res, next) => {
  try {
    const target = req.params.userId || req.params.id;
    const c = await connectionService.accept(req.user._id, target);
    socketService.emitToUser(c.requester, 'connection:accepted', { by: String(req.user._id) });
    socketService.emitToUser(c.recipient, 'connection:accepted', { by: String(req.user._id) });
    res.status(200).json(c);
  } catch (e) {
    if (e.status || e.statusCode) {
      return res.status(e.status || e.statusCode).json({ error: e.message });
    }
    next(e);
  }
};

export const reject = async (req, res, next) => {
  try {
    const target = req.params.userId || req.params.id;
    const c = await connectionService.reject(req.user._id, target);
    socketService.emitToUser(c.requester, 'connection:rejected', { by: String(req.user._id) });
    res.status(200).json(c);
  } catch (e) {
    if (e.status || e.statusCode) {
      return res.status(e.status || e.statusCode).json({ error: e.message });
    }
    next(e);
  }
};

export const respond = async (req, res, next) => {
  try {
    const isAccepted = req.body.action !== undefined
      ? req.body.action === 'accept'
      : (req.body.status !== undefined
          ? req.body.status === 'accepted'
          : (req.body.accept !== undefined ? Boolean(req.body.accept) : true));

    if (isAccepted) {
      return await accept(req, res, next);
    } else {
      return await reject(req, res, next);
    }
  } catch (e) {
    next(e);
  }
};

export const remove = async (req, res, next) => {
  try {
    const target = req.params.userId || req.params.id;
    await connectionService.remove(req.user._id, target);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
};

export const listMine = async (req, res, next) => {
  try {
    res.status(200).json(await connectionService.listMine(req.user._id));
  } catch (e) {
    next(e);
  }
};

export const getMyConnections = listMine;

export const listPending = async (req, res, next) => {
  try {
    res.status(200).json(await connectionService.listPending(req.user._id));
  } catch (e) {
    next(e);
  }
};

export const getSuggestions = async (req, res, next) => {
  try {
    res.status(200).json(await connectionService.getSuggestedConnections(req.user._id, Number(req.query.limit || 5)));
  } catch (e) {
    next(e);
  }
};

export const getStatus = async (req, res, next) => {
  try {
    const target = req.params.userId;
    const status = await connectionService.getStatus(req.user._id, target);
    res.status(200).json({ status });
  } catch (e) {
    next(e);
  }
};
