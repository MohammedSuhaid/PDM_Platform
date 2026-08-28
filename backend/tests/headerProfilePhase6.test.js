import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'fs';
import path from 'path';
import app from '../src/app.js';
import * as authService from '../src/services/authService.js';
import * as mediaIngestService from '../src/services/mediaIngestService.js';
import User from '../src/models/User.js';

let mongoServer;
let token;
let userObj;

beforeAll(async () => {
  try {
    mongoServer = await MongoMemoryServer.create();
  } catch (e) {
    await new Promise(r => setTimeout(r, 500));
    mongoServer = await MongoMemoryServer.create();
  }
  await mongoose.connect(mongoServer.getUri());

  const auth = await authService.registerUser({
    name: 'Header Profile QA Tester',
    email: 'header_profile_qa@example.com',
    password: 'password123'
  });
  token = auth.accessToken;
  userObj = auth.user;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Phase 6 Backend Tests: B1 through B9 Avatar & Header Suite', () => {
  it('B1: POST /api/users/me/avatar with 2 MB image returns 200 + valid URL', async () => {
    const twoMbBuffer = Buffer.alloc(2 * 1024 * 1024, 0xff); // 2 MB image buffer

    const res = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', twoMbBuffer, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.url).toBeDefined();
    expect(res.body.url).toMatch(/^\/media\/avatars\/[a-f0-9]+\/[0-9a-f-]+\.png$/);

    const updatedUser = await User.findById(userObj._id);
    expect(updatedUser.avatar).toBe(res.body.url);
  });

  it('B2: POST /api/users/me/avatar with .exe mime returns 415', async () => {
    const res = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('MZ binary executable content'), { filename: 'malware.exe', contentType: 'application/x-msdownload' });

    expect(res.status).toBe(415);
    expect(res.body.error).toBe('unsupported_mime');
  });

  it('B3: POST /api/users/me/avatar with 6 MB file returns 413', async () => {
    const sixMbBuffer = Buffer.alloc(6 * 1024 * 1024, 0xaa); // 6 MB buffer

    const res = await request(app)
      .post('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', sixMbBuffer, { filename: 'oversized.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(413);
    expect(res.body.error).toBe('too_large');
  });

  it('B4: POST /api/users/me/avatar with traversal filename returns 400', async () => {
    const res = await request(app)
      .post('/api/users/me/avatar?filename=../../etc/passwd')
      .set('Authorization', `Bearer ${token}`)
      .attach('avatar', Buffer.from('PNG content'), { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_filename');
  });

  it('B5: GET /media/avatars/<uid>/<hash>.png returns 200 with image/png content-type', async () => {
    const userAvatarDir = path.resolve('uploads', 'avatars', userObj._id.toString());
    fs.mkdirSync(userAvatarDir, { recursive: true });
    const avatarFilePath = path.join(userAvatarDir, 'test_hash.png');
    fs.writeFileSync(avatarFilePath, Buffer.from('89504e470d0a1a0a', 'hex'));

    const res = await request(app).get(`/media/avatars/${userObj._id}/test_hash.png`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('image/png');
  });

  it('B6: GET /media/avatars/<uid>/<hash>.png with Range header returns 206 partial content', async () => {
    const userAvatarDir = path.resolve('uploads', 'avatars', userObj._id.toString());
    fs.mkdirSync(userAvatarDir, { recursive: true });
    const avatarFilePath = path.join(userAvatarDir, 'range_avatar.png');
    fs.writeFileSync(avatarFilePath, Buffer.alloc(2048, 0x11));

    const res = await request(app)
      .get(`/media/avatars/${userObj._id}/range_avatar.png`)
      .set('Range', 'bytes=0-1023');

    expect(res.status).toBe(206);
    expect(res.headers['content-range']).toBeDefined();
    expect(res.headers['accept-ranges']).toBe('bytes');
  });

  it('B7: AuthService.registerUser does NOT pre-populate avatar (null in DB)', async () => {
    const newUserAuth = await authService.registerUser({
      name: 'Fresh Signup User',
      email: 'fresh_signup_null_avatar@example.com',
      password: 'password123'
    });

    const userInDb = await User.findById(newUserAuth.user._id);
    expect(userInDb.avatar).toBeNull();
  });

  it('B8: DELETE /api/users/me/avatar removes the field (sets to null)', async () => {
    // First ensure avatar has a value
    await User.findByIdAndUpdate(userObj._id, { $set: { avatar: '/media/avatars/test/sample.png' } });

    const res = await request(app)
      .delete('/api/users/me/avatar')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.avatar).toBeNull();

    const userInDb = await User.findById(userObj._id);
    expect(userInDb.avatar).toBeNull();
  });

  it('B9: Reels videos return 206 on Range and YouTube oEmbed probe persists', async () => {
    const sampleVideoDir = path.resolve('uploads', 'seed');
    fs.mkdirSync(sampleVideoDir, { recursive: true });
    const videoFilePath = path.join(sampleVideoDir, 'reel_sample.mp4');
    fs.writeFileSync(videoFilePath, Buffer.alloc(4096, 0x22));

    const res = await request(app)
      .get('/media/seed/reel_sample.mp4')
      .set('Range', 'bytes=0-500');

    expect(res.status).toBe(206);
    expect(res.headers['content-type']).toContain('video/mp4');

    const ytProbe = await mediaIngestService.probeEmbeddability('https://www.youtube.com/watch?v=Oe421EPjeBE');
    expect(ytProbe.source).toBe('youtube');
    expect(ytProbe.embeddable).toBe(true);
  });
});
