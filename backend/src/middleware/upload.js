import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';

// Rate Limiter: 5 uploads per minute per user/IP
export const uploadRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Upload rate limit exceeded. Please wait a minute before uploading again.' }
});

const ALLOWED_MIMES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf'
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userId = req.user ? req.user._id.toString() : 'guest';
    const uploadDir = path.resolve('uploads', userId);
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename to prevent path traversal
    const safeExt = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '').toLowerCase() || '.mp4';
    const randomHash = crypto.randomBytes(16).toString('hex');
    cb(null, `${randomHash}${safeExt}`);
  }
});

export const validateUploadFilename = (req, res, next) => {
  const target = req.query.filename || req.headers['x-filename'] || req.headers['content-disposition'] || '';
  if (target.includes('..') || target.includes('/') || target.includes('\\')) {
    const err = new Error('Invalid filename path traversal detected');
    err.statusCode = 400;
    return next(err);
  }
  next();
};

const fileFilter = (req, file, cb) => {
  // Reject path traversal in originalname
  if (file.originalname && (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\'))) {
    const err = new Error('Invalid filename path traversal detected');
    err.statusCode = 400;
    return cb(err, false);
  }

  // Check MIME allowlist
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    const err = new Error(`Unsupported media type: ${file.mimetype}`);
    err.statusCode = 415;
    return cb(err, false);
  }

  cb(null, true);
};

export const uploadMedia = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100 MB cap
  }
});
