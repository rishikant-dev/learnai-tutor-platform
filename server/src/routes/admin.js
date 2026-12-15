import { Router } from 'express';
import { z } from 'zod';
import { queryOne, queryAll, execute, getDbDriver } from '../db/connection.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();

// Every admin route requires BOTH valid Clerk authentication AND verified admin role
router.use(requireAuth, requireAdmin);

const updateRoleSchema = z.object({
  role: z.enum(['student', 'admin']),
});

const updateTicketStatusSchema = z.object({
  status: z.enum(['received', 'in_progress', 'resolved']),
});

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [usersCount, coursesCount, docsCount, quizzesCount, decksCount, reviewsCount, openTickets, auditEvents] =
      await Promise.all([
        queryOne('SELECT COUNT(*) as c FROM users'),
        queryOne('SELECT COUNT(*) as c FROM courses'),
        queryOne('SELECT COUNT(*) as c FROM documents'),
        queryOne('SELECT COUNT(*) as c FROM quizzes'),
        queryOne('SELECT COUNT(*) as c FROM flashcard_decks'),
        queryOne('SELECT COUNT(*) as c FROM reviews'),
        queryOne("SELECT COUNT(*) as c FROM contact_messages WHERE status != 'resolved'"),
        queryOne('SELECT COUNT(*) as c FROM security_audit_logs'),
      ]);

    const users = await queryAll(
      `SELECT u.id, u.name, u.email, u.role, u.education_level, u.streak_days, u.created_at,
              (SELECT COUNT(*) FROM courses c WHERE c.user_id = u.id) as course_count,
              (SELECT COUNT(*) FROM documents d WHERE d.user_id = u.id) as doc_count,
              (SELECT COUNT(*) FROM quizzes q WHERE q.user_id = u.id) as quiz_count
       FROM users u
       ORDER BY u.created_at DESC
       LIMIT 100`
    );

    const contactMessages = await queryAll(
      `SELECT id, name, email, subject, message, status, created_at
       FROM contact_messages
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const reviews = await queryAll(
      `SELECT id, author_name, author_role, rating, title, comment, created_at
       FROM reviews
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const securityLogs = await queryAll(
      `SELECT id, actor_user_id, event_type, severity, path, ip_address, details, created_at
       FROM security_audit_logs
       ORDER BY created_at DESC
       LIMIT 50`
    );

    res.json({
      dbDriver: getDbDriver(),
      stats: {
        users: Number(usersCount?.c || 0),
        courses: Number(coursesCount?.c || 0),
        documents: Number(docsCount?.c || 0),
        quizzes: Number(quizzesCount?.c || 0),
        flashcardDecks: Number(decksCount?.c || 0),
        reviews: Number(reviewsCount?.c || 0),
        openTickets: Number(openTickets?.c || 0),
        auditEvents: Number(auditEvents?.c || 0),
      },
      users,
      contactMessages,
      reviews,
      securityLogs,
    });
  })
);

router.patch(
  '/users/:id/role',
  validate({ body: updateRoleSchema }),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id && req.body.role !== 'admin') {
      throw new AppError('Admins cannot demote their own active admin role.', 400);
    }

    const target = await queryOne('SELECT id, email, role FROM users WHERE id = ?', [req.params.id]);
    if (!target) {
      throw new AppError('User not found.', 404);
    }

    await execute('UPDATE users SET role = ?, updated_at = ? WHERE id = ?', [
      req.body.role,
      new Date().toISOString(),
      target.id,
    ]);

    await logSecurityEvent({
      actorUserId: req.user.id,
      eventType: 'ADMIN_ROLE_CHANGE',
      severity: 'info',
      path: req.originalUrl,
      ipAddress: req.ip || '',
      details: `Changed ${target.email} role from ${target.role} to ${req.body.role}`,
    });

    res.json({ message: `Updated ${target.email} to ${req.body.role}.`, role: req.body.role });
  })
);

router.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      throw new AppError('Use your Profile page to delete your own account.', 400);
    }
    const target = await queryOne('SELECT id, email FROM users WHERE id = ?', [req.params.id]);
    if (!target) {
      throw new AppError('User not found.', 404);
    }

    await execute('DELETE FROM users WHERE id = ?', [target.id]);
    await logSecurityEvent({
      actorUserId: req.user.id,
      eventType: 'ADMIN_USER_DELETE',
      severity: 'medium',
      path: req.originalUrl,
      ipAddress: req.ip || '',
      details: `Removed user ${target.email}`,
    });

    res.json({ message: `Removed user ${target.email} and their data.` });
  })
);

router.patch(
  '/contacts/:id',
  validate({ body: updateTicketStatusSchema }),
  asyncHandler(async (req, res) => {
    const result = await execute('UPDATE contact_messages SET status = ? WHERE id = ?', [
      req.body.status,
      req.params.id,
    ]);
    if (result.changes === 0) {
      throw new AppError('Contact ticket not found.', 404);
    }
    res.json({ message: 'Ticket status updated.', status: req.body.status });
  })
);

router.delete(
  '/reviews/:id',
  asyncHandler(async (req, res) => {
    const result = await execute('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    if (result.changes === 0) {
      throw new AppError('Review not found.', 404);
    }
    await logSecurityEvent({
      actorUserId: req.user.id,
      eventType: 'ADMIN_REVIEW_DELETE',
      severity: 'info',
      path: req.originalUrl,
      ipAddress: req.ip || '',
      details: `Moderated review ${req.params.id}`,
    });
    res.json({ message: 'Review removed.' });
  })
);

export default router;
