import http from 'http';
import { io as Client } from 'socket.io-client';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { initSockets } from '../src/sockets/socket.js';

let mongoServer;
let server;
let clientSocketA;
let clientSocketB;
let port;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  server = http.createServer(app);
  initSockets(server);

  await new Promise((resolve) => {
    server.listen(0, () => {
      port = server.address().port;
      resolve();
    });
  });
});

afterAll(async () => {
  if (clientSocketA) clientSocketA.disconnect();
  if (clientSocketB) clientSocketB.disconnect();
  if (server) server.close();
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Socket.io Real-Time Subsystem Tests (F18, F23, F48)', () => {
  it('connects clients, joins room and broadcasts WebRTC signaling events', async () => {
    clientSocketA = Client(`http://localhost:${port}`);
    clientSocketB = Client(`http://localhost:${port}`);

    await new Promise((resolve) => {
      let connected = 0;
      const check = () => {
        connected++;
        if (connected === 2) resolve();
      };
      clientSocketA.on('connect', check);
      clientSocketB.on('connect', check);
    });

    const userJoinedPromise = new Promise((resolve) => {
      clientSocketA.on('webrtc:user-joined', (data) => {
        resolve(data);
      });
    });

    clientSocketA.emit('webrtc:join-room', { roomId: 'session_room_123', userId: 'userA' });
    clientSocketB.emit('webrtc:join-room', { roomId: 'session_room_123', userId: 'userB' });

    const joinedData = await userJoinedPromise;
    expect(joinedData.userId).toBe('userB');
  }, 15000);

  it('broadcasts exam tab-blur infraction alert to invigilator room within 500ms (F48)', async () => {
    clientSocketA.emit('exam:join', { examId: 'exam_456', role: 'invigilator', userId: 'invig_1' });
    clientSocketB.emit('exam:join', { examId: 'exam_456', role: 'examinee', userId: 'student_1' });

    await new Promise((r) => setTimeout(r, 100));

    const startTime = Date.now();

    const alertReceived = await new Promise((resolve) => {
      clientSocketA.on('examinee:infraction', (data) => {
        resolve({ data, elapsed: Date.now() - startTime });
      });

      clientSocketB.emit('exam:infraction', {
        examId: 'exam_456',
        userId: 'student_1',
        infraction: 'Tab blur detected'
      });
    });

    expect(alertReceived.data.userId).toBe('student_1');
    expect(alertReceived.data.infraction).toBe('Tab blur detected');
    expect(alertReceived.elapsed).toBeLessThan(500); // SLA < 500ms
  }, 15000);

  it('broadcasts real-time room:message and room:typing between room participants (Google Classroom style)', async () => {
    clientSocketA.emit('webrtc:join-room', { roomId: 'mentoring_room_777', userId: 'userA', userName: 'Alice' });
    clientSocketB.emit('webrtc:join-room', { roomId: 'mentoring_room_777', userId: 'userB', userName: 'Bob' });

    await new Promise((r) => setTimeout(r, 100));

    // Test room:message broadcast from B to A
    const messagePromise = new Promise((resolve) => {
      clientSocketA.on('room:message', (msg) => {
        resolve(msg);
      });
    });

    clientSocketB.emit('room:message', {
      roomId: 'mentoring_room_777',
      sender: 'Bob',
      senderId: 'userB',
      text: 'Hello from real-time mentoring!'
    });

    const receivedMsg = await messagePromise;
    expect(receivedMsg.text).toBe('Hello from real-time mentoring!');
    expect(receivedMsg.sender).toBe('Bob');

    // Test room:typing broadcast from B to A
    const typingPromise = new Promise((resolve) => {
      clientSocketA.on('room:typing', (t) => {
        resolve(t);
      });
    });

    clientSocketB.emit('room:typing', {
      roomId: 'mentoring_room_777',
      userName: 'Bob',
      isTyping: true
    });

    const typingData = await typingPromise;
    expect(typingData.userName).toBe('Bob');
    expect(typingData.isTyping).toBe(true);
  }, 15000);

  it('delivers real-time room:message across mismatched room prefix formats (room_789 vs 789)', async () => {
    clientSocketA.emit('room:join', { roomId: 'room_session_789', userId: 'userA', userName: 'Alice' });
    clientSocketB.emit('webrtc:join-room', { roomId: 'session_789', userId: 'userB', userName: 'Bob' });

    await new Promise((r) => setTimeout(r, 100));

    const messagePromise = new Promise((resolve) => {
      clientSocketA.on('room:message', (msg) => {
        resolve(msg);
      });
    });

    clientSocketB.emit('room:message', {
      roomId: 'session_789',
      sender: 'Bob',
      text: 'Prefix normalization verified!'
    });

    const received = await messagePromise;
    expect(received.text).toBe('Prefix normalization verified!');
    expect(received.roomId).toBe('session_789');
  }, 15000);
});
