import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { queryOne, queryAll, execute, getDbDriver } from '../db/connection.js';
import { validate } from '../middleware/validate.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isOpenAIConfigured } from '../services/openai.js';
import { isClerkConfigured } from '../config/env.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10).max(1000),
  authorRole: z.string().trim().min(2).max(80).optional(),
});

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    platform: 'Learn AI',
    dbDriver: getDbDriver(),
    openaiConfigured: isOpenAIConfigured(),
    clerkConfigured: isClerkConfigured(),
    timestamp: new Date().toISOString(),
  });
});

router.get(
  '/reviews',
  optionalAuth,
  asyncHandler(async (_req, res) => {
    const reviews = await queryAll(
      `SELECT id, author_name, author_role, rating, title, comment, verified, created_at
       FROM reviews
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const stats = await queryOne(
      'SELECT COUNT(*) as total, ROUND(AVG(rating), 2) as averageRating FROM reviews'
    );

    res.json({
      reviews,
      stats: {
        total: Number(stats?.total || 0),
        averageRating: Number(stats?.averagerating ?? stats?.averageRating ?? 5),
      },
    });
  })
);

router.post(
  '/reviews',
  requireAuth,
  validate({ body: reviewSchema }),
  asyncHandler(async (req, res) => {
    const { rating, title, comment, authorRole } = req.body;
    const id = crypto.randomUUID();

    await execute(
      `INSERT INTO reviews (id, user_id, author_name, author_role, rating, title, comment, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        id,
        req.user.id,
        req.user.name,
        authorRole || req.user.education_level || 'Learn AI Learner',
        rating,
        title,
        comment,
      ]
    );

    const created = await queryOne('SELECT * FROM reviews WHERE id = ?', [id]);
    res.status(201).json({ message: 'Thank you for sharing your review!', review: created });
  })
);

router.post(
  '/contact',
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    const { name, email, subject, message } = req.body;
    const id = crypto.randomUUID();

    await execute(
      `INSERT INTO contact_messages (id, name, email, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
      [id, name, email, subject, message]
    );

    res.status(201).json({
      message: 'Your message has been received! Our support team will reply soon.',
      ticketId: id.slice(0, 8).toUpperCase(),
    });
  })
);

export default router;
