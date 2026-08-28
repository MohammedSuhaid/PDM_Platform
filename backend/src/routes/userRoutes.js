import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import * as userController from '../controllers/userController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const AVATAR_DIR = path.resolve('uploads', 'avatars');

const avatarStorage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const userId = req.user ? req.user._id.toString() : 'guest';
    const dir = path.join(AVATAR_DIR, userId);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().slice(0, 6).replace(/[^a-z0-9.]/g, '') || '.png';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB cap
  fileFilter: (_req, file, cb) => {
    // Check path traversal
    if (file.originalname && (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\'))) {
      const err = new Error('PATH_TRAVERSAL');
      err.statusCode = 400;
      return cb(err, false);
    }
    const ok = /^image\/(png|jpe?g|webp|gif|avif|svg\+xml)$/.test(file.mimetype);
    if (!ok) {
      const err = new Error('UNSUPPORTED_MIME');
      err.statusCode = 415;
      return cb(err, false);
    }
    cb(null, true);
  }
});

const validateAvatarFilename = (req, res, next) => {
  const target = req.query.filename || req.headers['x-filename'] || '';
  if (target.includes('..') || target.includes('/') || target.includes('\\')) {
    return res.status(400).json({ error: 'invalid_filename', message: 'Invalid path traversal detected' });
  }
  next();
};

router.get('/me', protect, userController.getProfile);
router.put('/me', protect, userController.updateProfile);

router.post(
  '/me/avatar',
  protect,
  validateAvatarFilename,
  (req, res, next) => {
    avatarUpload.single('avatar')(req, res, (err) => {
      if (err) {
        if (/LIMIT_FILE_SIZE/.test(err.code || err.message) || err.message === 'File too large') {
          return res.status(413).json({ error: 'too_large', message: 'Avatar image must not exceed 5 MB' });
        }
        if (/UNSUPPORTED_MIME/.test(err.message)) {
          return res.status(415).json({ error: 'unsupported_mime', message: 'Only image files (png, jpeg, webp, gif, avif, svg) are permitted' });
        }
        if (/PATH_TRAVERSAL/.test(err.message)) {
          return res.status(400).json({ error: 'invalid_filename', message: 'Path traversal detected in filename' });
        }
        return res.status(400).json({ error: 'upload_failed', detail: err.message });
      }
      next();
    });
  },
  userController.uploadAvatar
);

router.delete('/me/avatar', protect, userController.deleteAvatar);

router.get('/skill-swap', optionalAuth, userController.getSkillSwapListings);
router.get('/discovery', optionalAuth, userController.getDiscovery);
router.get('/:id', optionalAuth, userController.getProfile);

export default router;
