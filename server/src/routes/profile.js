import { Router } from 'express';
import { z } from 'zod';
import { clerkClient } from '@clerk/express';
import { queryOne, execute } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { isClerkConfigured } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth);

// Strict field allowlist — role / id / email cannot be modified via profile PATCH
const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    bio: z.string().trim().max(500).optional(),
    education_level: z.string().trim().min(2).max(80).optional(),
    learning_goal: z.string().trim().min(2).max(250).optional(),
    preferred_style: z.string().trim().min(2).max(80).optional(),
    avatar_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    daily_goal_minutes: z.number().int().min(10).max(480).optional(),
  })
  .strict();

router.get('/', (req, res) => {
  res.json({
    profile: req.user,
    authProvider: 'clerk',
  });
});

router.patch(
  '/',
  validate({ body: updateProfileSchema }),
  asyncHandler(async (req, res) => {
    const fields = req.body;
    const allowed = [
      'name',
      'bio',
      'education_level',
      'learning_goal',
      'preferred_style',
      'avatar_color',
      'daily_goal_minutes',
    ];

    const updates = [];
    const values = [];
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(new Date().toISOString());
      values.push(req.user.id);
      await execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    }

    const updated = await queryOne(
      `SELECT id, name, email, role, bio, education_level, learning_goal,
              preferred_style, avatar_color, daily_goal_minutes, streak_days,
              last_active_date, created_at
       FROM users WHERE id = ?`,
      [req.user.id]
    );

    res.json({ message: 'Profile updated successfully.', profile: updated });
  })
);

router.delete(
  '/',
  asyncHandler(async (req, res) => {
    await execute('DELETE FROM users WHERE id = ?', [req.user.id]);
    if (isClerkConfigured()) {
      await clerkClient.users.deleteUser(req.user.id).catch(() => {});
    }
    res.json({ message: 'Your account and associated data have been permanently deleted.' });
  })
);

export default router;
