import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'",
        'https://*.clerk.accounts.dev',
        'https://*.clerk.com',
        'https://challenges.cloudflare.com',
      ],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        'https:',
        'https://img.clerk.com',
      ],
      connectSrc: [
        "'self'",
        env.CLIENT_URL,
        'https://*.clerk.accounts.dev',
        'https://*.clerk.com',
        'https://clerk-telemetry.com',
      ],
      frameSrc: [
        "'self'",
        'https://*.clerk.accounts.dev',
        'https://*.clerk.com',
        'https://challenges.cloudflare.com',
      ],
      workerSrc: ["'self'", 'blob:'],
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

function getAllowedOrigins() {
  const origins = [
    env.CLIENT_URL,
    process.env.RENDER_EXTERNAL_URL,
    `http://localhost:${env.PORT}`,
    `http://127.0.0.1:${env.PORT}`,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ].filter(Boolean);
  return origins;
}

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    if (!origin || getAllowedOrigins().includes(origin)) {
      return callback(null, true);
    }
    const err = new Error('CORS origin denied');
    err.statusCode = 403;
    return callback(err, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again shortly.' },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

export const aiRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 200 : 35,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI generation rate limit reached. Please wait a moment.' },
});

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/\0/g, '');
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(val)) {
      if (!FORBIDDEN_KEYS.has(k)) {
        cleaned[k] = cleanValue(v);
      }
    }
    return cleaned;
  }
  return val;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = cleanValue(req.query);
  }
  next();
}

export function csrfOriginGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }
  const host = req.headers.host;
  const sameHostOrigin = host && (origin === `https://${host}` || origin === `http://${host}`);
  if (!sameHostOrigin && !getAllowedOrigins().includes(origin)) {
    return res.status(403).json({ error: 'Cross-origin state-changing request blocked by security policy.' });
  }
  return next();
}
