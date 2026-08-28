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
  const examRoomsParticipants = new Map();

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

    // Multi-Peer WebRTC Signaling & Tutoring Streams
    const handleJoinRoom = ({ roomId, userId, userName }) => {
      const rawId = (roomId || '').toString();
      const cleanId = rawId.replace(/^room_/, '');
      if (!cleanId) return;

      const roomKey = `room_${cleanId}`;
      socket.join(roomKey);
      socket.join(cleanId);

      // Get existing sockets in this room (excluding current socket)
      const clientsInRoom = io.sockets.adapter.rooms.get(roomKey);
      const existingPeers = [];
      if (clientsInRoom) {
        for (const sockId of clientsInRoom) {
          if (sockId !== socket.id) {
            existingPeers.push(sockId);
          }
        }
      }

      // Tell newly joined user about existing peers in the room
      socket.emit('webrtc:existing-peers', existingPeers);

      // Notify existing peers that a new user joined
      const joinNotification = {
        userId,
        userName: userName || 'Peer',
        socketId: socket.id
      };
      socket.to(roomKey).emit('webrtc:user-joined', joinNotification);
      socket.to(cleanId).emit('webrtc:user-joined', joinNotification);
    };

    socket.on('webrtc:join-room', handleJoinRoom);
    socket.on('room:join', handleJoinRoom);

    socket.on('webrtc:signal', ({ targetSocketId, signalData, senderId, streamType }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:signal', {
          signalData,
          senderId,
          socketId: socket.id,
          streamType: streamType || 'camera'
        });
      }
    });

    socket.on('webrtc:stream-type', ({ roomId, streamType, userId }) => {
      const cleanId = (roomId || '').toString().replace(/^room_/, '');
      socket.to(`room_${cleanId}`).emit('webrtc:stream-type', {
        socketId: socket.id,
        userId,
        streamType
      });
      socket.to(cleanId).emit('webrtc:stream-type', {
        socketId: socket.id,
        userId,
        streamType
      });
    });

    // Real-Time Classroom Mentoring Room Chat (Item 4)
    socket.on('room:message', (messageData) => {
      if (!messageData) return;
      const rawRoomId = messageData.roomId || Array.from(socket.rooms).find((r) => r.startsWith('room_'));
      const cleanRoomId = (rawRoomId || '').toString().replace(/^room_/, '');
      if (cleanRoomId) {
        const payload = {
          ...messageData,
          roomId: cleanRoomId,
          id: messageData.id || `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          timestamp: messageData.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        socket.to(`room_${cleanRoomId}`).emit('room:message', payload);
        socket.to(cleanRoomId).emit('room:message', payload);
      }
    });

    // Real-Time Classroom Mentoring Typing Telemetry (Google Classroom Style)
    socket.on('room:typing', ({ roomId, userName, isTyping }) => {
      const rawRoomId = roomId || Array.from(socket.rooms).find((r) => r.startsWith('room_'));
      const cleanRoomId = (rawRoomId || '').toString().replace(/^room_/, '');
      if (cleanRoomId) {
        const payload = {
          userName: userName || 'Peer',
          isTyping: Boolean(isTyping)
        };
        socket.to(`room_${cleanRoomId}`).emit('room:typing', payload);
        socket.to(cleanRoomId).emit('room:typing', payload);
      }
    });

    // Real-Time Tutoring Room Invite
    socket.on('tutoring:invite_student', ({ targetUserId, roomId, sessionId, tutorName, skill }) => {
      if (targetUserId) {
        const uid = targetUserId.toString();
        io.to(`user:${uid}`).emit('tutoring:room_invite', {
          roomId,
          sessionId,
          tutorName: tutorName || 'Your Mentor',
          skill: skill || 'Tutoring Session',
          joinUrl: `/tutoring/room/${sessionId}`,
          timestamp: new Date().toISOString()
        });
        io.to(`user:${uid}`).emit('notification', {
          id: Date.now().toString(),
          type: 'session_request',
          data: {
            title: 'Tutoring Room Invitation',
            message: `${tutorName || 'Your Mentor'} invited you to join a live tutoring room for ${skill || 'Mentorship'}.`,
            url: `/tutoring/room/${sessionId}`
          },
          timestamp: new Date().toISOString()
        });
      }
    });

    // Real-Time Exam Candidate Invite
    socket.on('exam:invite_candidate', ({ targetUserId, examId, title, supervisorName }) => {
      if (targetUserId) {
        const uid = targetUserId.toString();
        io.to(`user:${uid}`).emit('exam:invitation_received', {
          examId,
          title: title || 'Scheduled Examination',
          supervisorName: supervisorName || 'Exam Supervisor',
          joinUrl: `/exams/${examId}/room`,
          timestamp: new Date().toISOString()
        });
        io.to(`user:${uid}`).emit('notification', {
          id: Date.now().toString(),
          type: 'exam_invite',
          data: {
            title: 'Live Exam Invitation',
            message: `You have been invited to sit for "${title || 'Exam'}" proctored by ${supervisorName || 'Supervisor'}.`,
            url: `/exams/${examId}/room`
          },
          timestamp: new Date().toISOString()
        });
      }
    });

    // Exam Live Monitoring, Proctoring, Multi-User Participants & Live Room Chat
    socket.on('exam:join', ({ examId, role, userId, examineeName, userName, avatar }) => {
      const cleanExamId = (examId || '').toString().replace(/^exam_/, '');
      if (!cleanExamId) return;

      const roomKey = `exam_${cleanExamId}`;
      socket.join(roomKey);
      socket.join(cleanExamId);

      const uId = (userId || socket.id).toString();
      const pName = examineeName || userName || (role === 'supervisor' ? 'Exam Creator' : 'Candidate');
      const pRole = role || 'examinee';

      if (!examRoomsParticipants.has(cleanExamId)) {
        examRoomsParticipants.set(cleanExamId, new Map());
      }
      const roomMap = examRoomsParticipants.get(cleanExamId);
      roomMap.set(uId, {
        userId: uId,
        socketId: socket.id,
        name: pName,
        role: pRole,
        avatar: avatar || null,
        joinedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      // Broadcast real-time user joined event (Live notification in exam room)
      io.to(roomKey).emit('exam:user_joined', {
        userId: uId,
        userName: pName,
        role: pRole,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      // Broadcast full participants update to the room
      io.to(roomKey).emit('exam:participants_update', Array.from(roomMap.values()));

      if (pRole === 'examinee') {
        io.to(roomKey).emit('examinee:status', {
          userId: uId,
          name: pName,
          status: 'online',
          socketId: socket.id,
          timestamp: new Date()
        });
      }
    });

    // Real-Time Side-by-Side Exam Proctoring & Candidate Chat
    socket.on('exam:message', (msgData) => {
      const rawExamId = msgData.examId || Array.from(socket.rooms).find((r) => r.startsWith('exam_'));
      const cleanExamId = (rawExamId || '').toString().replace(/^exam_/, '');
      if (!cleanExamId) return;

      const payload = {
        id: msgData.id || `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        examId: cleanExamId,
        sender: msgData.sender || 'Participant',
        senderId: msgData.senderId || null,
        role: msgData.role || 'examinee',
        text: msgData.text || '',
        timestamp: msgData.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      io.to(`exam_${cleanExamId}`).emit('exam:message', payload);
      io.to(cleanExamId).emit('exam:message', payload);
    });

    // Proctor / Creator issue warning to examinee
    socket.on('exam:warn_user', ({ examId, targetUserId, message, warningCount }) => {
      const cleanExamId = (examId || '').toString().replace(/^exam_/, '');
      if (!cleanExamId) return;

      const payload = {
        examId: cleanExamId,
        targetUserId,
        message: message || 'Proctor warning: please remain focused on your exam script.',
        warningCount: warningCount || 1,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      io.to(`exam_${cleanExamId}`).emit('proctor:warning', payload);
      io.to(cleanExamId).emit('proctor:warning', payload);
    });

    // Proctor / Creator expel participant from exam room
    socket.on('exam:expel_user', async ({ examId, targetUserId, targetUserName, reason }) => {
      const cleanExamId = (examId || '').toString().replace(/^exam_/, '');
      if (!cleanExamId) return;

      try {
        const { expelExaminee } = await import('../services/examService.js');
        await expelExaminee(cleanExamId, socket.id, targetUserId, reason);
      } catch (err) {
        logger.error('Error recording expulsion in DB:', { error: err.message });
      }

      // Remove from active room map
      if (examRoomsParticipants.has(cleanExamId)) {
        examRoomsParticipants.get(cleanExamId).delete(targetUserId.toString());
        io.to(`exam_${cleanExamId}`).emit('exam:participants_update', Array.from(examRoomsParticipants.get(cleanExamId).values()));
      }

      const payload = {
        examId: cleanExamId,
        targetUserId,
        targetUserName,
        reason: reason || 'Expelled by invigilator due to infractions or rule violations.'
      };

      io.to(`exam_${cleanExamId}`).emit('exam:expelled', payload);
      io.to(cleanExamId).emit('exam:expelled', payload);
    });

    // Assign Invigilator role in real-time
    socket.on('exam:assign_invigilator', ({ examId, targetUserId, targetUserName }) => {
      const cleanExamId = (examId || '').toString().replace(/^exam_/, '');
      if (!cleanExamId) return;

      if (examRoomsParticipants.has(cleanExamId)) {
        const pMap = examRoomsParticipants.get(cleanExamId);
        const userEntry = pMap.get(targetUserId.toString());
        if (userEntry) {
          userEntry.role = 'invigilator';
        }
        io.to(`exam_${cleanExamId}`).emit('exam:participants_update', Array.from(pMap.values()));
      }

      io.to(`exam_${cleanExamId}`).emit('exam:invigilator_assigned', {
        examId: cleanExamId,
        targetUserId,
        targetUserName
      });
    });

    socket.on('exam:proctor_signal', ({ targetSocketId, signalData, userId, name }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('exam:proctor_signal', {
          signalData,
          userId,
          name,
          socketId: socket.id
        });
      }
    });

    socket.on('tab-blur', async (data) => {
      const cleanExamId = (data.examId || '').toString().replace(/^exam_/, '');
      const userId = data.userId || data.examineeId;
      const examineeName = data.examineeName || data.name || 'Candidate';
      const details = data.details || 'Window lost focus / Tab blurred during proctored exam';

      try {
        const { recordInfraction } = await import('../services/examService.js');
        const record = await recordInfraction(cleanExamId, userId, { type: 'tab_switch', details });
        const payload = {
          userId,
          examineeName,
          type: 'tab-blur',
          details,
          infractionCount: record.infractionCount,
          status: record.status,
          timestamp: new Date()
        };
        io.to(`exam_${cleanExamId}`).emit('examinee:infraction', payload);
        io.to(cleanExamId).emit('examinee:infraction', payload);
        io.to(`exam_${cleanExamId}`).emit('tab-blur', payload);
        io.to(cleanExamId).emit('tab-blur', payload);
      } catch (err) {
        logger.error('Error logging tab-blur via socket', { error: err.message });
      }
    });

    socket.on('exam:infraction', ({ examId, userId, infraction }) => {
      const cleanExamId = (examId || '').toString().replace(/^exam_/, '');
      const payload = {
        userId,
        infraction,
        timestamp: new Date()
      };
      io.to(`exam_${cleanExamId}`).emit('examinee:infraction', payload);
      io.to(cleanExamId).emit('examinee:infraction', payload);
    });

    socket.on('proctor:warning', (data) => {
      const cleanExamId = (data.examId || '').toString().replace(/^exam_/, '');
      if (cleanExamId) {
        io.to(`exam_${cleanExamId}`).emit('proctor:warning', data);
        io.to(cleanExamId).emit('proctor:warning', data);
      }
    });

    socket.on('exam:suspend', (data) => {
      const cleanExamId = (data.examId || '').toString().replace(/^exam_/, '');
      if (cleanExamId) {
        io.to(`exam_${cleanExamId}`).emit('exam:suspend', data);
        io.to(cleanExamId).emit('exam:suspend', data);
      }
    });

    socket.on('disconnect', () => {
      for (const [userId, sockId] of onlineUsers.entries()) {
        if (sockId === socket.id) {
          onlineUsers.delete(userId);
          io.emit('users:online', Array.from(onlineUsers.keys()));
          break;
        }
      }

      // Clean up from examRoomsParticipants
      for (const [eId, roomMap] of examRoomsParticipants.entries()) {
        for (const [uId, entry] of roomMap.entries()) {
          if (entry.socketId === socket.id) {
            roomMap.delete(uId);
            io.to(`exam_${eId}`).emit('exam:participants_update', Array.from(roomMap.values()));
            break;
          }
        }
      }

      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
