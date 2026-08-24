import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as connectionService from '../src/services/connectionService.js';
import * as messageService from '../src/services/messageService.js';
import * as postService from '../src/services/postService.js';
import * as authService from '../src/services/authService.js';
import Connection from '../src/models/Connection.js';
import Conversation from '../src/models/Conversation.js';
import Post from '../src/models/Post.js';
import User from '../src/models/User.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Connection.deleteMany({});
  await Conversation.deleteMany({});
  await Post.deleteMany({});
  await User.deleteMany({});
});

describe('timelineService & connection management', () => {
  it('sends connection request and normalizes string status accepted', async () => {
    const userA = await authService.registerUser({ name: 'UserA', email: 'a@ex.com', password: 'password123' });
    const userB = await authService.registerUser({ name: 'UserB', email: 'b@ex.com', password: 'password123' });

    const reqConn = await connectionService.sendConnectionRequest(userA.user._id, userB.user._id, 'Student-Tutor');
    expect(reqConn.status).toBe('pending');

    // Test Issue 1 fix: passing string 'accepted'
    const responded = await connectionService.respondRequest(userB.user._id, reqConn._id, 'accepted');
    expect(responded.status).toBe('accepted');
  });

  it('declines connection request with string status declined', async () => {
    const userA = await authService.registerUser({ name: 'UserA', email: 'a2@ex.com', password: 'password123' });
    const userB = await authService.registerUser({ name: 'UserB', email: 'b2@ex.com', password: 'password123' });

    const reqConn = await connectionService.sendConnectionRequest(userA.user._id, userB.user._id, 'Peer');
    const responded = await connectionService.respondRequest(userB.user._id, reqConn._id, 'declined');
    expect(responded.status).toBe('declined');
  });

  it('creates group conversation with multiple peers', async () => {
    const admin = await authService.registerUser({ name: 'Admin', email: 'adm@ex.com', password: 'password123' });
    const peer1 = await authService.registerUser({ name: 'Peer1', email: 'p1@ex.com', password: 'password123' });
    const peer2 = await authService.registerUser({ name: 'Peer2', email: 'p2@ex.com', password: 'password123' });

    const group = await messageService.createGroupConversation(
      admin.user._id,
      [peer1.user._id.toString(), peer2.user._id.toString()],
      'React Study Squad'
    );

    expect(group.isGroup).toBe(true);
    expect(group.groupName).toBe('React Study Squad');
    expect(group.participants).toHaveLength(3);
  });
});
