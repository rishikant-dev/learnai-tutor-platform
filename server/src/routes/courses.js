import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { queryOne, queryAll, execute } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateCourse } from '../services/openai.js';
import { retrieveRelevantPages } from '../services/rag.js';
import { logActivity } from '../services/activity.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });
const lessonParamsSchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid(),
});

const generateCourseSchema = z.object({
  topic: z.string().trim().min(2, 'Enter a valid course topic').max(150),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  durationWeeks: z.number().int().min(1).max(16).default(4),
  goal: z.string().trim().max(300).optional().default(''),
  includeUploadedNotes: z.boolean().optional().default(true),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rows = await queryAll(
      `SELECT id, title, topic, target_level, duration_weeks, overview,
              total_lessons, completed_lessons, university_verification_json,
              created_at, updated_at
       FROM courses WHERE user_id = ?
       ORDER BY updated_at DESC`,
      [req.user.id]
    );

    const courses = rows.map((c) => ({
      ...c,
      universityVerification: JSON.parse(c.university_verification_json || '{}'),
    }));

    res.json({ courses });
  })
);

router.post(
  '/generate',
  aiRateLimiter,
  validate({ body: generateCourseSchema }),
  asyncHandler(async (req, res) => {
    const { topic, level, durationWeeks, goal, includeUploadedNotes } = req.body;

    let userDocsContext = '';
    if (includeUploadedNotes) {
      const pages = await retrieveRelevantPages(req.user.id, topic, { limit: 3 });
      userDocsContext = pages
        .map((p) => `[${p.title} - Page ${p.pageNumber}]: ${p.content.slice(0, 700)}`)
        .join('\n\n');
    }

    const generated = await generateCourse({
      topic,
      level,
      durationWeeks,
      goal,
      userDocsContext,
    });

    const courseId = crypto.randomUUID();
    const modules = generated.modules || [];
    const totalLessons = modules.reduce(
      (sum, m) => sum + (Array.isArray(m.lessons) ? m.lessons.length : 0),
      0
    );
    const nowIso = new Date().toISOString();

    await execute(
      `INSERT INTO courses (
        id, user_id, title, topic, target_level, duration_weeks, overview,
        generation_methodology, sources_json, university_verification_json,
        total_lessons, completed_lessons, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        courseId,
        req.user.id,
        generated.title || `${topic} Mastery`,
        topic,
        level,
        durationWeeks,
        generated.overview || '',
        generated.generationMethodology || '',
        JSON.stringify(generated.sources || []),
        JSON.stringify(generated.universityVerification || {}),
        totalLessons,
        nowIso,
        nowIso,
      ]
    );

    for (let mIdx = 0; mIdx < modules.length; mIdx += 1) {
      const mod = modules[mIdx];
      const moduleId = crypto.randomUUID();
      await execute(
        `INSERT INTO course_modules (id, course_id, module_index, title, description, diagram_mermaid, diagram_caption)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          moduleId,
          courseId,
          mIdx + 1,
          mod.title || `Module ${mIdx + 1}`,
          mod.description || '',
          mod.diagramMermaid || null,
          mod.diagramCaption || null,
        ]
      );

      const modLessons = mod.lessons || [];
      for (let lIdx = 0; lIdx < modLessons.length; lIdx += 1) {
        const les = modLessons[lIdx];
        await execute(
          `INSERT INTO course_lessons (
            id, module_id, course_id, lesson_index, title, duration_minutes,
            content_markdown, key_takeaways_json, figure_mermaid, figure_caption, references_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            moduleId,
            courseId,
            lIdx + 1,
            les.title || `Lesson ${lIdx + 1}`,
            Number(les.durationMinutes) || 20,
            les.contentMarkdown || '',
            JSON.stringify(les.keyTakeaways || []),
            les.figureMermaid || null,
            les.figureCaption || null,
            JSON.stringify(les.references || []),
          ]
        );
      }
    }

    await logActivity(
      req.user.id,
      'course_generate',
      `Generated course "${generated.title || topic}" (${totalLessons} lessons)`,
      10,
      { courseId }
    );

    res.status(201).json({
      message: 'Course generated and verified against university curricula!',
      courseId,
      demoMode: Boolean(generated.demoMode),
    });
  })
);

router.get(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const course = await queryOne(
      'SELECT * FROM courses WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!course) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_COURSE',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted GET on course ${req.params.id}`,
      });
      throw new AppError('Course not found.', 404);
    }

    const modules = await queryAll(
      'SELECT * FROM course_modules WHERE course_id = ? ORDER BY module_index ASC',
      [course.id]
    );

    const lessons = await queryAll(
      'SELECT * FROM course_lessons WHERE course_id = ? ORDER BY lesson_index ASC',
      [course.id]
    );

    const enrichedModules = modules.map((m) => ({
      ...m,
      lessons: lessons
        .filter((l) => l.module_id === m.id)
        .map((l) => ({
          ...l,
          completed: Boolean(l.completed),
          keyTakeaways: JSON.parse(l.key_takeaways_json || '[]'),
          references: JSON.parse(l.references_json || '[]'),
        })),
    }));

    res.json({
      course: {
        ...course,
        sources: JSON.parse(course.sources_json || '[]'),
        universityVerification: JSON.parse(course.university_verification_json || '{}'),
        modules: enrichedModules,
      },
    });
  })
);

router.patch(
  '/:courseId/lessons/:lessonId/toggle',
  validate({ params: lessonParamsSchema }),
  asyncHandler(async (req, res) => {
    const lesson = await queryOne(
      `SELECT cl.* FROM course_lessons cl
       JOIN courses c ON c.id = cl.course_id
       WHERE cl.id = ? AND cl.course_id = ? AND c.user_id = ?`,
      [req.params.lessonId, req.params.courseId, req.user.id]
    );

    if (!lesson) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_LESSON',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted toggle on course ${req.params.courseId} lesson ${req.params.lessonId}`,
      });
      throw new AppError('Lesson not found.', 404);
    }

    const nextCompleted = lesson.completed ? 0 : 1;
    const nowIso = new Date().toISOString();
    await execute(
      `UPDATE course_lessons SET completed = ?, completed_at = ? WHERE id = ?`,
      [nextCompleted, nextCompleted ? nowIso : null, lesson.id]
    );

    const counts = await queryOne(
      `SELECT COUNT(*) as total, COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) as done
       FROM course_lessons WHERE course_id = ?`,
      [req.params.courseId]
    );

    await execute(
      `UPDATE courses SET total_lessons = ?, completed_lessons = ?, updated_at = ? WHERE id = ?`,
      [Number(counts.total), Number(counts.done || 0), nowIso, req.params.courseId]
    );

    if (nextCompleted === 1) {
      await logActivity(
        req.user.id,
        'course_lesson',
        `Completed lesson "${lesson.title}"`,
        lesson.duration_minutes || 20,
        { courseId: req.params.courseId, lessonId: lesson.id }
      );
    }

    res.json({
      lessonId: lesson.id,
      completed: Boolean(nextCompleted),
      completedLessons: Number(counts.done || 0),
      totalLessons: Number(counts.total),
    });
  })
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const resDel = await execute('DELETE FROM courses WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);

    if (resDel.changes === 0) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_COURSE',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted DELETE on course ${req.params.id}`,
      });
      throw new AppError('Course not found.', 404);
    }

    res.json({ message: 'Course deleted.' });
  })
);

export default router;
