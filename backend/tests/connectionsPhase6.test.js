import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import { io as ClientIO } from 'socket.io-client';
import app from '../src/app.js';
import { initSockets } from '../src/sockets/socket.js';
import * as authService from '../src/services/authService.js';
import * as connectionService from '../src/services/connectionService.js';
import * as postService from '../src/services/postService.js';
import User from '../src/models/User.js';
import Post from '../src/models/Post.js';
import Connection from '../src/models/Connection.js';
import Conversation from '../src/models/Conversation.js';

let mongoServer;
let server;
let serverPort;

let userA, tokenA;
let userB, tokenB;
let userC, tokenC;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  server = http.createServer(app);
  initSockets(server);

  await new Promise((resolve) => {
    server.listen(0, () => {
      serverPort = server.address().port;
      resolve();
    });
  });

  const authA = await authService.registerUser({ name: 'User Alice', email: 'alice@example.com', password: 'password123' });
  userA = authA.user;
  tokenA = authA.accessToken;

  const authB = await authService.registerUser({ name: 'User Bob', email: 'bob@example.com', password: 'password123' });
  userB = authB.user;
  tokenB = authB.accessToken;

  const authC = await authService.registerUser({ name: 'User Charlie', email: 'charlie@example.com', password: 'password123' });
  userC = authC.user;
  tokenC = authC.accessToken;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(async () => {
  await Connection.deleteMany({});
  await Post.deleteMany({});
  await Conversation.deleteMany({});
});

describe('Round 5 Backend Tests: B1 through B12 (Connections, Feed, Gating & Sockets)', () => {
  it('B1: POST /api/connections on new user returns 201 status=pending', async () => {
    const res = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ recipientId: userB._id.toString(), message: 'Hi Bob!' });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.requester.toString()).toBe(userA._id.toString());
    expect(res.body.recipient.toString()).toBe(userB._id.toString());
  });

  it('B2: Second user accepts via POST /api/connections/:userId/accept returns 200 status=accepted', async () => {
    await connectionService.request(userA._id, userB._id, 'peer', 'Connect with me');

    const res = await request(app)
      .post(`/api/connections/${userA._id}/accept`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('accepted');

    const isConn = await connectionService.isConnected(userA._id, userB._id);
    expect(isConn).toBe(true);
  });

  it('B3: Cross-ping auto-accepts when both users request simultaneously', async () => {
    // Alice requests Bob
    await connectionService.request(userA._id, userB._id, 'peer', 'Alice to Bob');

    // Bob requests Alice -> should trigger mutual auto-accept
    const res = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ recipientId: userA._id.toString(), message: 'Bob to Alice' });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('accepted');
    expect(res.body.auto).toBe(true);

    const isConn = await connectionService.isConnected(userA._id, userB._id);
    expect(isConn).toBe(true);
  });

  it('B4: Cannot connect to self returns 400 cannot_self_connect', async () => {
    const res = await request(app)
      .post('/api/connections')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ recipientId: userA._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('cannot_self_connect');
  });

  it('B5: DELETE /api/connections/<uid> removes the link', async () => {
    await connectionService.request(userA._id, userB._id);
    await connectionService.accept(userB._id, userA._id);

    const res = await request(app)
      .delete(`/api/connections/${userB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(204);

    const isConn = await connectionService.isConnected(userA._id, userB._id);
    expect(isConn).toBe(false);
  });

  it('B6: GET /api/posts/feed while alone shows only own posts', async () => {
    // Alice and Charlie both post
    await Post.create({ author: userA._id, content: 'Alice post alone' });
    await Post.create({ author: userC._id, content: 'Charlie post alone' });

    const res = await request(app)
      .get('/api/posts/feed')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(1);
    expect(res.body.posts[0].author._id.toString()).toBe(userA._id.toString());
  });

  it('B7: GET /api/posts/feed after accept shows friend posts', async () => {
    await connectionService.request(userA._id, userB._id);
    await connectionService.accept(userB._id, userA._id);

    await Post.create({ author: userA._id, content: 'Alice post' });
    await Post.create({ author: userB._id, content: 'Bob friend post' });
    await Post.create({ author: userC._id, content: 'Charlie stranger post' });

    const res = await request(app)
      .get('/api/posts/feed')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(2);
    const authors = res.body.posts.map(p => p.author._id.toString());
    expect(authors).toContain(userA._id.toString());
    expect(authors).toContain(userB._id.toString());
    expect(authors).not.toContain(userC._id.toString());
  });

  it('B8: GET /api/posts/feed with broken-media post is excluded from feed', async () => {
    await connectionService.request(userA._id, userB._id);
    await connectionService.accept(userB._id, userA._id);

    await Post.create({
      author: userB._id,
      content: 'Bob broken post',
      media: [{ source: 'mp4', url: 'https://broken.com/video.mp4', status: 'broken' }]
    });

    await Post.create({
      author: userB._id,
      content: 'Bob valid post',
      media: [{ source: 'mp4', url: 'https://valid.com/video.mp4', status: 'live' }]
    });

    const res = await request(app)
      .get('/api/posts/feed')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(1);
    expect(res.body.posts[0].content).toBe('Bob valid post');
  });

  it('B9: POST /api/conversations with non-friend (no session) returns 403 not_connected', async () => {
    const res = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ recipientId: userC._id.toString() });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('not_connected');
  });

  it('B10: POST /api/conversations between connected users returns 201 conversation', async () => {
    await connectionService.request(userA._id, userB._id);
    await connectionService.accept(userB._id, userA._id);

    const res = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ recipientId: userB._id.toString() });

    expect([200, 201]).toContain(res.status);
    expect(res.body.participants).toHaveLength(2);
  });

  it('B11: Socket emit: connection:request reaches recipient room', (done) => {
    const clientSocket = ClientIO(`http://127.0.0.1:${serverPort}`);

    clientSocket.on('connect', () => {
      clientSocket.emit('user:join', userB._id.toString());

      clientSocket.on('connection:request', (data) => {
        expect(data.from).toBe(userA._id.toString());
        clientSocket.disconnect();
        done();
      });

      // Alice sends request to Bob
      request(app)
        .post('/api/connections')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ recipientId: userB._id.toString(), message: 'Socket test request' })
        .end();
    });
  });

  it('B12: Socket emit: connection:accepted reaches requester room', (done) => {
    connectionService.request(userA._id, userB._id).then(() => {
      const clientSocket = ClientIO(`http://127.0.0.1:${serverPort}`);

      clientSocket.on('connect', () => {
        clientSocket.emit('user:join', userA._id.toString());

        clientSocket.on('connection:accepted', (data) => {
          expect(data.by).toBe(userB._id.toString());
          clientSocket.disconnect();
          done();
        });

        // Bob accepts Alice's request
        request(app)
          .post(`/api/connections/${userA._id}/accept`)
          .set('Authorization', `Bearer ${tokenB}`)
          .end();
      });
    });
  });
});
