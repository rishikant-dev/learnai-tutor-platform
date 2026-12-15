import { clerkMiddleware, getAuth, clerkClient } from '@clerk/express';
import { queryOne, execute } from '../db/connection.js';
import { isClerkConfigured, getAdminEmails } from '../config/env.js';
import { logSecurityEvent } from '../services/audit.js';

export function initClerkMiddleware() {
  if (!isClerkConfigured()) {
    return (_req, _res, next) => next();
  }
  return clerkMiddleware();
}

/**
 * Ensures the authenticated Clerk user has a synced profile row in PostgreSQL/SQLite,
 * syncs admin role from ADMIN_EMAILS if listed, and updates daily streak.
 */
async function syncAndLoadUser(clerkUserId) {
  let user = await queryOne(
    `SELECT id, name, email, role, bio, education_level, learning_goal,
            preferred_style, avatar_color, daily_goal_minutes, streak_days,
            last_active_date, created_at
     FROM users WHERE id = ?`,
    [clerkUserId]
  );

  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  const adminEmails = getAdminEmails();

  if (!user) {
    let name = 'Learn AI Learner';
    let email = `${clerkUserId}@clerk.local`;

    try {
      const clerkUser = await clerkClient.users.getUser(clerkUserId);
      const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim();
      name =
        fullName ||
        clerkUser.username ||
        clerkUser.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
        name;
      email = clerkUser.emailAddresses?.[0]?.emailAddress || email;
    } catch {
      // Fallback to placeholder metadata
    }

    const assignedRole = adminEmails.has(email.toLowerCase()) ? 'admin' : 'student';

    await execute(
      `INSERT INTO users (id, name, email, password_hash, role, last_active_date, created_at, updated_at)
       VALUES (?, ?, ?, '', ?, ?, ?, ?)`,
      [clerkUserId, name, email, assignedRole, today, nowIso, nowIso]
    );

    user = await queryOne(
      `SELECT id, name, email, role, bio, education_level, learning_goal,
              preferred_style, avatar_color, daily_goal_minutes, streak_days,
              last_active_date, created_at
       FROM users WHERE id = ?`,
      [clerkUserId]
    );
  } else {
    if (adminEmails.has((user.email || '').toLowerCase()) && user.role !== 'admin') {
      await execute('UPDATE users SET role = ?, updated_at = ? WHERE id = ?', [
        'admin',
        nowIso,
        user.id,
      ]);
      user.role = 'admin';
    }

    if (user.last_active_date !== today) {
      let nextStreak = user.streak_days || 1;
      if (user.last_active_date) {
        const prev = new Date(user.last_active_date);
        const curr = new Date(today);
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          nextStreak += 1;
        } else if (diffDays > 1) {
          nextStreak = 1;
        }
      }
      await execute(
        'UPDATE users SET streak_days = ?, last_active_date = ?, updated_at = ? WHERE id = ?',
        [nextStreak, today, nowIso, user.id]
      );
      user.streak_days = nextStreak;
      user.last_active_date = today;
    }
  }

  return user;
}

export async function requireAuth(req, res, next) {
  if (!isClerkConfigured()) {
    return res.status(503).json({
      error:
        'Clerk authentication is not configured yet. Add CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in server/.env.',
    });
  }

  try {
    const auth = getAuth(req);
    if (!auth?.userId) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Clerk.' });
    }

    req.clerkAuth = auth;
    req.user = await syncAndLoadUser(auth.userId);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Clerk session. Please sign in again.' });
  }
}

export async function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    await logSecurityEvent({
      actorUserId: req.user?.id || null,
      eventType: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'high',
      path: req.originalUrl,
      ipAddress: req.ip || '',
      details: `Blocked non-admin access attempt by user ${req.user?.email || 'anonymous'}`,
    });
    return res.status(403).json({
      error: 'Forbidden: Administrator privileges are required to access this resource.',
    });
  }
  return next();
}

export async function optionalAuth(req, _res, next) {
  if (!isClerkConfigured()) return next();
  try {
    const auth = getAuth(req);
    if (auth?.userId) {
      req.clerkAuth = auth;
      req.user = await syncAndLoadUser(auth.userId);
    }
  } catch {
    // Ignore optional auth failures
  }
  return next();
}
