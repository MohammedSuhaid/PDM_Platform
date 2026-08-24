import { Server } from 'socket.io';
import logger from '../utils/logger.js';
import { setSocketInstance } from '../services/socketService.js';

export const initSockets = (server) => {
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  setSocketInstance(io);

  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    socket.on('user:join', (userId) => {
      const uid = userId ? userId.toString() : '';
      if (uid) {
        socket.join(`user:${uid}`);
        onlineUsers.set(uid, socket.id);
        io.emit('users:online', Array.from(onlineUsers.keys()));
      }
    });

    // Messaging Room
    socket.on('conversation:join', (conversationId) => {
      socket.join(`conv_${conversationId}`);
    });

    socket.on('message:send', ({ conversationId, message }) => {
      io.to(`conv_${conversationId}`).emit('message:received', message);
    });

    // WebRTC Signaling
    socket.on('webrtc:join-room', ({ roomId, userId }) => {
      socket.join(`room_${roomId}`);
      socket.to(`room_${roomId}`).emit('webrtc:user-joined', { userId, socketId: socket.id });
    });

    socket.on('webrtc:signal', ({ targetSocketId, signalData, senderId }) => {
      io.to(targetSocketId).emit('webrtc:signal', { signalData, senderId, socketId: socket.id });
    });

    // Exam Live Monitoring
    socket.on('exam:join', ({ examId, role, userId }) => {
      socket.join(`exam_${examId}`);
      if (role === 'examinee') {
        io.to(`exam_${examId}`).emit('examinee:status', { userId, status: 'online', timestamp: new Date() });
      }
    });

    socket.on('exam:infraction', ({ examId, userId, infraction }) => {
      io.to(`exam_${examId}`).emit('examinee:infraction', {
        userId,
        infraction,
        timestamp: new Date()
      });
    });

    socket.on('disconnect', () => {
      for (const [userId, sockId] of onlineUsers.entries()) {
        if (sockId === socket.id) {
          onlineUsers.delete(userId);
          io.emit('users:online', Array.from(onlineUsers.keys()));
          break;
        }
      }
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
