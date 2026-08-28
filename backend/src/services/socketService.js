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

// Nuha's Real-Time Notification Socket Relay (Nuha_101)
export const sendNotification = (userId, type, data) => {
  if (!ioInstance || !userId) return null;
  const uid = userId._id ? userId._id.toString() : userId.toString();
  const notification = {
    id: Date.now().toString(),
    type,
    data,
    timestamp: new Date().toISOString(),
    read: false
  };
  ioInstance.to(`user:${uid}`).emit('notification', notification);
  return notification;
};

export default {
  setSocketInstance,
  getSocketInstance,
  emitToUser,
  sendNotification
};
