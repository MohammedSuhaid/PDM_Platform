let ioInstance = null;

export const setSocketInstance = (io) => {
  ioInstance = io;
};

export const getSocketInstance = () => ioInstance;

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  const uid = userId._id ? userId._id.toString() : userId.toString();
  ioInstance.to(`user:${uid}`).emit(event, payload);
};

export default {
  setSocketInstance,
  getSocketInstance,
  emitToUser
};
