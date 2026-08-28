import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Notification from '../src/models/Notification.js';
import * as notificationService from '../src/services/notificationService.js';
import { generateTokens } from '../src/services/authService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Notification Service & Controller Tests', () => {
  let userA, userB, adminUser, userAToken, userBToken, adminToken;

  beforeEach(async () => {
    await User.deleteMany({});
    await Notification.deleteMany({});

    userA = await User.create({
      name: 'Alice Student',
      email: 'alice@test.com',
      password: 'password123',
      role: 'student',
      skillsTeach: ['JavaScript']
    });

    userB = await User.create({
      name: 'Bob Tutor',
      email: 'bob@test.com',
      password: 'password123',
      role: 'tutor',
      skillsTeach: ['Algorithms']
    });

    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });

    userAToken = generateTokens(userA).accessToken;
    userBToken = generateTokens(userB).accessToken;
    adminToken = generateTokens(adminUser).accessToken;
  });

  describe('Service Layer Tests', () => {
    it('creates and retrieves a notification successfully', async () => {
      const notif = await notificationService.createNotification({
        recipient: userB._id,
        sender: userA._id,
        type: 'post_like',
        title: 'New Like',
        message: 'Alice liked your post',
        url: '/feed'
      });

      expect(notif).toBeDefined();
      expect(notif.recipient.toString()).toBe(userB._id.toString());
      expect(notif.sender.name).toBe('Alice Student');
      expect(notif.type).toBe('post_like');
      expect(notif.read).toBe(false);

      const unreadCount = await notificationService.getUnreadCount(userB._id);
      expect(unreadCount).toBe(1);
    });

    it('suppresses self-notifications when sender is recipient', async () => {
      const notif = await notificationService.createNotification({
        recipient: userA._id,
        sender: userA._id,
        type: 'post_like',
        title: 'Self Like',
        message: 'You liked your own post',
        url: '/feed'
      });

      expect(notif).toBeNull();
      const count = await Notification.countDocuments({ recipient: userA._id });
      expect(count).toBe(0);
    });

    it('marks a single notification as read', async () => {
      const notif = await notificationService.createNotification({
        recipient: userA._id,
        sender: userB._id,
        type: 'session_booked',
        title: 'Session Booked',
        message: 'Bob accepted your session',
        url: '/calendar'
      });

      expect(notif.read).toBe(false);

      const updated = await notificationService.markAsRead(userA._id, notif._id);
      expect(updated.read).toBe(true);

      const unreadCount = await notificationService.getUnreadCount(userA._id);
      expect(unreadCount).toBe(0);
    });

    it('marks all notifications as read in bulk', async () => {
      await notificationService.createNotification({
        recipient: userA._id,
        sender: userB._id,
        type: 'post_like',
        title: 'Like 1',
        message: 'Bob liked post 1'
      });

      await notificationService.createNotification({
        recipient: userA._id,
        sender: userB._id,
        type: 'post_comment',
        title: 'Comment 1',
        message: 'Bob commented on post 1'
      });

      let unreadCount = await notificationService.getUnreadCount(userA._id);
      expect(unreadCount).toBe(2);

      await notificationService.markAllAsRead(userA._id);

      unreadCount = await notificationService.getUnreadCount(userA._id);
      expect(unreadCount).toBe(0);
    });

    it('deletes a notification successfully', async () => {
      const notif = await notificationService.createNotification({
        recipient: userA._id,
        type: 'system_update',
        title: 'System Notice',
        message: 'Platform update scheduled'
      });

      const res = await notificationService.deleteNotification(userA._id, notif._id);
      expect(res.success).toBe(true);

      const found = await Notification.findById(notif._id);
      expect(found).toBeNull();
    });

    it('broadcasts system updates to all active users', async () => {
      const result = await notificationService.createSystemBroadcast({
        title: 'NexusEdu Maintenance Notice',
        message: 'Brief platform upgrade tonight at 12:00 AM UTC.',
        url: '/'
      });

      // 3 users in database (userA, userB, adminUser)
      expect(result.sentCount).toBe(3);

      const userANotifs = await notificationService.getUserNotifications(userA._id);
      expect(userANotifs.notifications.length).toBe(1);
      expect(userANotifs.notifications[0].type).toBe('system_update');
      expect(userANotifs.notifications[0].title).toBe('NexusEdu Maintenance Notice');
    });
  });

  describe('HTTP API Endpoints', () => {
    it('GET /api/notifications returns paginated list and unreadCount', async () => {
      await notificationService.createNotification({
        recipient: userA._id,
        sender: userB._id,
        type: 'connection_accepted',
        title: 'Connection Accepted',
        message: 'Bob accepted your connection request'
      });

      const res = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.notifications.length).toBe(1);
      expect(res.body.unreadCount).toBe(1);
      expect(res.body.notifications[0].title).toBe('Connection Accepted');
    });

    it('GET /api/notifications/unread-count returns fast badge count', async () => {
      await notificationService.createNotification({
        recipient: userA._id,
        type: 'system_update',
        title: 'Update',
        message: 'Hello'
      });

      const res = await request(app)
        .get('/api/notifications/unread-count')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.unreadCount).toBe(1);
    });

    it('PUT /api/notifications/read-all marks all user notifications as read', async () => {
      await notificationService.createNotification({
        recipient: userA._id,
        type: 'system_update',
        title: 'Notice 1',
        message: 'Hello 1'
      });

      const res = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);

      const countRes = await request(app)
        .get('/api/notifications/unread-count')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(countRes.body.unreadCount).toBe(0);
    });

    it('POST /api/notifications/system dispatches broadcast when called by admin', async () => {
      const res = await request(app)
        .post('/api/notifications/system')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Scheduled Feature Release',
          message: 'Notification bell is now live for all users.'
        });

      expect(res.status).toBe(201);
      expect(res.body.sentCount).toBe(3);
    });

    it('POST /api/notifications/system rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post('/api/notifications/system')
        .set('Authorization', `Bearer ${userAToken}`)
        .send({
          title: 'Unauthorized Broadcast',
          message: 'Should fail'
        });

      expect(res.status).toBe(403);
    });
  });
});
