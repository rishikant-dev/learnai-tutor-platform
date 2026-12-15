import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { isClerkConfigured } from '../config/env.js';

const router = Router();

router.get('/status', (_req, res) => {
  res.json({
    provider: 'clerk',
    configured: isClerkConfigured(),
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: req.user,
    provider: 'clerk',
  });
});

export default router;
