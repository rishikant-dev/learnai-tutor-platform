import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { queryOne, queryAll, execute } from '../db/connection.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/security.js';
import { uploadDocumentMiddleware } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { extractDocumentPages } from '../services/pdfParser.js';
import { retrieveRelevantPages, retrieveRelevantCourseLessons } from '../services/rag.js';
import { askTutor } from '../services/openai.js';
import { logActivity } from '../services/activity.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });

const chatSchema = z.object({
  sessionId: z.string().uuid().optional(),
  docId: z.string().uuid().nullable().optional(),
  courseId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  forceOnlineSearch: z.boolean().optional().default(false),
});

router.get(
  '/documents',
  asyncHandler(async (req, res) => {
    const docs = await queryAll(
      `SELECT id, title, original_filename, mime_type, size_bytes, total_pages, doc_type, created_at
       FROM documents
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ documents: docs });
  })
);

router.post(
  '/documents',
  uploadDocumentMiddleware.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Please attach a PDF, TXT, MD, CSV, or JSON file.', 400);
    }

    const docId = crypto.randomUUID();
    const title = (req.body?.title || '').trim() || path.parse(req.file.originalname).name;

    let pages;
    try {
      pages = await extractDocumentPages(
        req.file.path,
        req.file.mimetype,
        req.file.originalname
      );
    } catch (err) {
      await fs.unlink(req.file.path).catch(() => {});
      throw new AppError(`Could not parse uploaded file: ${err.message}`, 400);
    }

    await execute(
      `INSERT INTO documents (id, user_id, title, original_filename, stored_filename, mime_type, size_bytes, total_pages, doc_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'tutor_doc')`,
      [
        docId,
        req.user.id,
        title,
        req.file.originalname,
        req.file.filename,
        req.file.mimetype,
        req.file.size,
        pages.length,
      ]
    );

    for (const p of pages) {
      await execute(
        `INSERT INTO document_pages (id, document_id, page_number, content) VALUES (?, ?, ?, ?)`,
        [crypto.randomUUID(), docId, p.pageNumber, p.content]
      );
    }

    await logActivity(
      req.user.id,
      'doc_upload',
      `Uploaded study note "${title}" (${pages.length} pages)`,
      5,
      { docId }
    );

    const created = await queryOne('SELECT * FROM documents WHERE id = ?', [docId]);
    res.status(201).json({
      message: `Indexed "${title}" across ${pages.length} page(s) for exact citations.`,
      document: created,
    });
  })
);

router.delete(
  '/documents/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const doc = await queryOne(
      'SELECT id, stored_filename FROM documents WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!doc) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_DOC',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted DELETE on document ${req.params.id}`,
      });
      throw new AppError('Document not found.', 404);
    }

    await execute('DELETE FROM documents WHERE id = ? AND user_id = ?', [doc.id, req.user.id]);
    if (doc.stored_filename && !doc.stored_filename.startsWith('online-')) {
      await fs.unlink(path.join(env.UPLOAD_DIR, doc.stored_filename)).catch(() => {});
    }

    res.json({ message: 'Document deleted.' });
  })
);

router.get(
  '/sessions',
  asyncHandler(async (req, res) => {
    const sessions = await queryAll(
      `SELECT id, title, context_doc_id, context_course_id, created_at, updated_at
       FROM tutor_sessions WHERE user_id = ?
       ORDER BY updated_at DESC LIMIT 25`,
      [req.user.id]
    );

    res.json({ sessions });
  })
);

router.get(
  '/sessions/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const session = await queryOne(
      'SELECT * FROM tutor_sessions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!session) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_SESSION',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted GET on tutor session ${req.params.id}`,
      });
      throw new AppError('Tutor session not found.', 404);
    }

    const rawMessages = await queryAll(
      `SELECT id, role, content, citations_json, source_mode, created_at
       FROM tutor_messages WHERE session_id = ?
       ORDER BY created_at ASC`,
      [session.id]
    );

    const messages = rawMessages.map((m) => ({
      ...m,
      citations: JSON.parse(m.citations_json || '[]'),
    }));

    res.json({ session, messages });
  })
);

router.post(
  '/chat',
  aiRateLimiter,
  validate({ body: chatSchema }),
  asyncHandler(async (req, res) => {
    const { sessionId, docId, courseId, message, forceOnlineSearch } = req.body;
    const nowIso = new Date().toISOString();

    let activeSessionId = sessionId;
    let sessionDocId = null;
    let sessionCourseId = null;
    if (activeSessionId) {
      const existing = await queryOne(
        'SELECT id, context_doc_id, context_course_id FROM tutor_sessions WHERE id = ? AND user_id = ?',
        [activeSessionId, req.user.id]
      );
      if (!existing) {
        throw new AppError('Tutor session not found.', 404);
      }
      sessionDocId = existing.context_doc_id || null;
      sessionCourseId = existing.context_course_id || null;
    } else {
      activeSessionId = crypto.randomUUID();
      const title = message.slice(0, 56) + (message.length > 56 ? '...' : '');
      await execute(
        `INSERT INTO tutor_sessions (id, user_id, title, context_doc_id, context_course_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [activeSessionId, req.user.id, title, docId || null, courseId || null, nowIso, nowIso]
      );
    }

    const effectiveDocId = docId !== undefined ? docId : sessionDocId;
    const effectiveCourseId = courseId !== undefined ? courseId : sessionCourseId;

    if (effectiveDocId) {
      const ownsDoc = await queryOne(
        'SELECT id FROM documents WHERE id = ? AND user_id = ?',
        [effectiveDocId, req.user.id]
      );
      if (!ownsDoc) {
        await logSecurityEvent({
          actorUserId: req.user.id,
          eventType: 'IDOR_OR_MISSING_DOC',
          severity: 'medium',
          path: req.originalUrl,
          ipAddress: req.ip || '',
          details: `Attempted tutor chat with document ${effectiveDocId}`,
        });
        throw new AppError('Referenced document not found.', 404);
      }
      if (docId && docId !== sessionDocId) {
        await execute(
          'UPDATE tutor_sessions SET context_doc_id = ?, context_course_id = NULL WHERE id = ?',
          [docId, activeSessionId]
        );
      }
    }

    if (effectiveCourseId) {
      const ownsCourse = await queryOne(
        'SELECT id FROM courses WHERE id = ? AND user_id = ?',
        [effectiveCourseId, req.user.id]
      );
      if (!ownsCourse) {
        await logSecurityEvent({
          actorUserId: req.user.id,
          eventType: 'IDOR_OR_MISSING_COURSE',
          severity: 'medium',
          path: req.originalUrl,
          ipAddress: req.ip || '',
          details: `Attempted tutor chat with course ${effectiveCourseId}`,
        });
        throw new AppError('Referenced course not found.', 404);
      }
      if (courseId && courseId !== sessionCourseId) {
        await execute(
          'UPDATE tutor_sessions SET context_course_id = ?, context_doc_id = NULL WHERE id = ?',
          [courseId, activeSessionId]
        );
      }
    }

    const historyDesc = await queryAll(
      `SELECT role, content, source_mode FROM tutor_messages WHERE session_id = ? ORDER BY created_at DESC LIMIT 8`,
      [activeSessionId]
    );
    const history = historyDesc.reverse();

    const userMsgId = crypto.randomUUID();
    await execute(
      `INSERT INTO tutor_messages (id, session_id, role, content, citations_json, source_mode, created_at)
       VALUES (?, ?, 'user', ?, '[]', 'user', ?)`,
      [userMsgId, activeSessionId, message, new Date().toISOString()]
    );

    const lastAssistantMsg = [...history].reverse().find((m) => m.role === 'assistant');
    const wasDiscussingUpload =
      lastAssistantMsg?.source_mode === 'uploaded_data' ||
      lastAssistantMsg?.source_mode === 'course_content';

    let retrievedPages = [];
    if (!forceOnlineSearch) {
      if (effectiveCourseId) {
        retrievedPages = await retrieveRelevantCourseLessons(req.user.id, message, {
          courseId: effectiveCourseId,
          limit: 6,
          allowCourseFallback: true,
        });
      } else if (effectiveDocId) {
        retrievedPages = await retrieveRelevantPages(req.user.id, message, {
          docId: effectiveDocId,
          limit: 8,
          allowDocFallback: true,
        });
      } else {
        const docHits = await retrieveRelevantPages(req.user.id, message, {
          docId: null,
          limit: 5,
          allowDocFallback: wasDiscussingUpload && Boolean(sessionDocId),
        });
        const courseHits = await retrieveRelevantCourseLessons(req.user.id, message, {
          courseId: null,
          limit: 5,
          allowCourseFallback: wasDiscussingUpload && Boolean(sessionCourseId),
        });
        retrievedPages = [...courseHits, ...docHits]
          .sort((a, b) => b.score - a.score)
          .slice(0, 6);
      }
    }

    if (!effectiveDocId && !effectiveCourseId && retrievedPages.length > 0) {
      if (retrievedPages[0].type === 'course') {
        await execute('UPDATE tutor_sessions SET context_course_id = ? WHERE id = ?', [
          retrievedPages[0].courseId,
          activeSessionId,
        ]);
      } else {
        await execute('UPDATE tutor_sessions SET context_doc_id = ? WHERE id = ?', [
          retrievedPages[0].documentId,
          activeSessionId,
        ]);
      }
    }

    const result = await askTutor({
      query: message,
      retrievedPages,
      history,
      preferredStyle: req.user.preferred_style,
      forceOnlineSearch,
    });

    const assistantMsgId = crypto.randomUUID();
    const afterIso = new Date().toISOString();
    await execute(
      `INSERT INTO tutor_messages (id, session_id, role, content, citations_json, source_mode, created_at)
       VALUES (?, ?, 'assistant', ?, ?, ?, ?)`,
      [
        assistantMsgId,
        activeSessionId,
        result.answer,
        JSON.stringify(result.citations || []),
        result.sourceMode,
        afterIso,
      ]
    );

    await execute('UPDATE tutor_sessions SET updated_at = ? WHERE id = ?', [
      afterIso,
      activeSessionId,
    ]);

    await logActivity(req.user.id, 'tutor_chat', `Asked AI Tutor: "${message.slice(0, 48)}"`, 5, {
      sessionId: activeSessionId,
      sourceMode: result.sourceMode,
    });

    res.json({
      sessionId: activeSessionId,
      message: {
        id: assistantMsgId,
        role: 'assistant',
        content: result.answer,
        citations: result.citations,
        source_mode: result.sourceMode,
        demoMode: Boolean(result.demoMode),
      },
    });
  })
);

export default router;
