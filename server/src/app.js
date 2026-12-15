import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './config/env.js';
import { initDatabase } from './db/schema.js';
import {
  helmetMiddleware,
  corsMiddleware,
  apiRateLimiter,
  sanitizeRequest,
  csrfOriginGuard,
} from './middleware/security.js';
import { initClerkMiddleware } from './middleware/auth.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import dashboardRoutes from './routes/dashboard.js';
import tutorRoutes from './routes/tutor.js';
import coursesRoutes from './routes/courses.js';
import booksRoutes from './routes/books.js';
import quizzesRoutes from './routes/quizzes.js';
import flashcardsRoutes from './routes/flashcards.js';
import progressRoutes from './routes/progress.js';
import profileRoutes from './routes/profile.js';
import adminRoutes from './routes/admin.js';

export async function createApp() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);

  app.use(helmetMiddleware);
  app.use(corsMiddleware);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use(initClerkMiddleware());
  app.use('/api', apiRateLimiter);
  app.use('/api', csrfOriginGuard);

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/tutor', tutorRoutes);
  app.use('/api/courses', coursesRoutes);
  app.use('/api/books', booksRoutes);
  app.use('/api/quizzes', quizzesRoutes);
  app.use('/api/flashcards', flashcardsRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/admin', adminRoutes);

  const presentationFile = path.resolve(env.SERVER_ROOT, '../presentation/learn-ai-presentation.html');
  app.get('/presentation', (_req, res, next) => {
    if (!fs.existsSync(presentationFile)) return next();
    res.sendFile(presentationFile);
  });
  app.get('/presentation/download', (_req, res, next) => {
    if (!fs.existsSync(presentationFile)) return next();
    res.download(presentationFile, 'Learn-AI-Project-Presentation.html');
  });

  const clientDist = path.resolve(env.SERVER_ROOT, '../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
