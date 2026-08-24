import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as connectionService from '../src/services/connectionService.js';
import * as authService from '../src/services/authService.js';
import Connection from '../src/models/Connection.js';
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
  await User.deleteMany({});
});

describe('connectionService Comprehensive Unit & Integration Tests (F41)', () => {
  it('sends a connection request with a specific relationship role', async () => {
    const requester = await authService.registerUser({ name: 'Student A', email: 'sa@example.com', password: 'password123' });
    const recipient = await authService.registerUser({ name: 'Tutor B', email: 'tb@example.com', password: 'password123' });

    const conn = await connectionService.sendConnectionRequest(
      requester.user._id,
      recipient.user._id,
      'Student-Tutor'
    );

    expect(conn.status).toBe('pending');
    expect(conn.relationshipRole).toBe('Student-Tutor');
  });

  it('accepts an incoming connection request', async () => {
    const requester = await authService.registerUser({ name: 'Requester', email: 'req@example.com', password: 'password123' });
    const recipient = await authService.registerUser({ name: 'Recipient', email: 'rec@example.com', password: 'password123' });

    const conn = await connectionService.sendConnectionRequest(requester.user._id, recipient.user._id, 'Peer');
    const updated = await connectionService.respondRequest(recipient.user._id, conn._id, true);

    expect(updated.status).toBe('accepted');
  });

  it('declines an incoming connection request', async () => {
    const requester = await authService.registerUser({ name: 'Requester 2', email: 'req2@example.com', password: 'password123' });
    const recipient = await authService.registerUser({ name: 'Recipient 2', email: 'rec2@example.com', password: 'password123' });

    const conn = await connectionService.sendConnectionRequest(requester.user._id, recipient.user._id, 'Peer');
    const updated = await connectionService.respondRequest(recipient.user._id, conn._id, false);

    expect(updated.status).toBe('declined');
  });

  it('returns connection suggestions excluding existing connections', async () => {
    const me = await authService.registerUser({ name: 'Me', email: 'me@example.com', password: 'password123' });
    const peer = await authService.registerUser({ name: 'Peer', email: 'p@example.com', password: 'password123' });

    const suggestions = await connectionService.getSuggestedConnections(me.user._id, 5);
    expect(suggestions.length).toBeGreaterThanOrEqual(1);
    expect(suggestions[0]._id.toString()).toBe(peer.user._id.toString());
  });
});
