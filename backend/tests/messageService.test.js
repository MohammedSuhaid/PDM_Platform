import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as messageService from '../src/services/messageService.js';
import * as authService from '../src/services/authService.js';
import Conversation from '../src/models/Conversation.js';
import Message from '../src/models/Message.js';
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
  await Conversation.deleteMany({});
  await Message.deleteMany({});
  await User.deleteMany({});
});

describe('messageService Comprehensive Unit & Integration Tests (F42 → F45)', () => {
  it('creates a 1-on-1 direct conversation between two users', async () => {
    const userA = await authService.registerUser({ name: 'User A', email: 'a@example.com', password: 'password123' });
    const userB = await authService.registerUser({ name: 'User B', email: 'b@example.com', password: 'password123' });

    const convo = await messageService.getOrCreateConversation(userA.user._id, userB.user._id);
    expect(convo.participants).toHaveLength(2);
    expect(convo.isGroup).toBe(false);

    // Fetching again returns existing conversation
    const sameConvo = await messageService.getOrCreateConversation(userA.user._id, userB.user._id);
    expect(sameConvo._id.toString()).toBe(convo._id.toString());
  });

  it('creates a multi-user group chat conversation', async () => {
    const userA = await authService.registerUser({ name: 'User A', email: 'ga@example.com', password: 'password123' });
    const userB = await authService.registerUser({ name: 'User B', email: 'gb@example.com', password: 'password123' });
    const userC = await authService.registerUser({ name: 'User C', email: 'gc@example.com', password: 'password123' });

    const groupConvo = await messageService.createGroupConversation(
      userA.user._id,
      [userB.user._id, userC.user._id],
      'CS470 Study Squad'
    );

    expect(groupConvo.isGroup).toBe(true);
    expect(groupConvo.groupName).toBe('CS470 Study Squad');
    expect(groupConvo.participants).toHaveLength(3);
  });

  it('sends and retrieves messages within a conversation', async () => {
    const sender = await authService.registerUser({ name: 'Sender', email: 's@example.com', password: 'password123' });
    const recipient = await authService.registerUser({ name: 'Recipient', email: 'r@example.com', password: 'password123' });

    const convo = await messageService.getOrCreateConversation(sender.user._id, recipient.user._id);
    const msg = await messageService.sendMessage(convo._id, sender.user._id, 'Hello there!');

    expect(msg.text).toBe('Hello there!');
    expect(msg.sender._id.toString()).toBe(sender.user._id.toString());

    const messages = await messageService.getConversationMessages(convo._id);
    expect(messages).toHaveLength(1);
    expect(messages[0].text).toBe('Hello there!');
  });
});
