import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.md', '.csv', '.json']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/octet-stream',
]);

fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.txt';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

export const uploadDocumentMiddleware = multer({
  storage,
  limits: {
    fileSize: env.UPLOAD_MAX_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(
        new AppError(
          `Unsupported file extension "${ext}". Allowed types: PDF, TXT, MD, CSV, JSON.`,
          400
        )
      );
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError(`Unsupported MIME type "${file.mimetype}".`, 400));
    }
    return cb(null, true);
  },
});
