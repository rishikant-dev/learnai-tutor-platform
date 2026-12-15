import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { queryOne, queryAll, execute } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateQuiz } from '../services/openai.js';
import { retrieveRelevantPages } from '../services/rag.js';
import { logActivity } from '../services/activity.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });

const generateQuizSchema = z.object({
  topic: z.string().trim().min(2).max(150),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'exam']).default('intermediate'),
  count: z.number().int().min(3).max(15).default(6),
  docId: z.string().uuid().optional(),
});

const submitQuizSchema = z.object({
  answers: z.array(z.number().int().min(-1).max(10)),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const quizzes = await queryAll(
      `SELECT id, title, topic, difficulty, score, total_questions, completed_at, created_at
       FROM quizzes WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ quizzes });
  })
);

router.post(
  '/generate',
  aiRateLimiter,
  validate({ body: generateQuizSchema }),
  asyncHandler(async (req, res) => {
    const { topic, difficulty, count, docId } = req.body;

    let contextText = '';
    if (docId) {
      const ownsDoc = await queryOne(
        'SELECT id FROM documents WHERE id = ? AND user_id = ?',
        [docId, req.user.id]
      );
      if (!ownsDoc) {
        await logSecurityEvent({
          actorUserId: req.user.id,
          eventType: 'IDOR_OR_MISSING_DOC',
          severity: 'medium',
          path: req.originalUrl,
          ipAddress: req.ip || '',
          details: `Attempted quiz generation from doc ${docId}`,
        });
        throw new AppError('Referenced document not found.', 404);
      }

      const pages = await retrieveRelevantPages(req.user.id, topic, {
        docId,
        limit: 4,
        allowDocFallback: true,
      });
      contextText = pages
        .map((p) => `[${p.title} - Page ${p.pageNumber}]: ${p.content.slice(0, 900)}`)
        .join('\n\n');
    }

    const generated = await generateQuiz({ topic, difficulty, count, contextText });
    const quizId = crypto.randomUUID();
    const questions = generated.questions || [];

    await execute(
      `INSERT INTO quizzes (id, user_id, title, topic, difficulty, source_type, source_id, questions_json, total_questions)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        quizId,
        req.user.id,
        generated.title || `${topic} Quiz`,
        topic,
        difficulty,
        docId ? 'document' : 'topic',
        docId || null,
        JSON.stringify(questions),
        questions.length,
      ]
    );

    const created = await queryOne('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    res.status(201).json({
      quiz: {
        ...created,
        questions,
      },
      demoMode: Boolean(generated.demoMode),
    });
  })
);

router.get(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const quiz = await queryOne('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);

    if (!quiz) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_QUIZ',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted GET on quiz ${req.params.id}`,
      });
      throw new AppError('Quiz not found.', 404);
    }

    res.json({
      quiz: {
        ...quiz,
        questions: JSON.parse(quiz.questions_json || '[]'),
        userAnswers: quiz.user_answers_json ? JSON.parse(quiz.user_answers_json) : null,
      },
    });
  })
);

router.post(
  '/:id/submit',
  validate({ params: idParamSchema, body: submitQuizSchema }),
  asyncHandler(async (req, res) => {
    const quiz = await queryOne('SELECT * FROM quizzes WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);

    if (!quiz) {
      throw new AppError('Quiz not found.', 404);
    }

    const questions = JSON.parse(quiz.questions_json || '[]');
    const answers = req.body.answers;
    let score = 0;

    const results = questions.map((q, idx) => {
      const selected = answers[idx] ?? -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    await execute(
      `UPDATE quizzes SET user_answers_json = ?, score = ?, completed_at = ? WHERE id = ? AND user_id = ?`,
      [JSON.stringify(answers), score, new Date().toISOString(), quiz.id, req.user.id]
    );

    await logActivity(
      req.user.id,
      'quiz_complete',
      `Scored ${score}/${questions.length} on "${quiz.title}" (${quiz.difficulty})`,
      10,
      { quizId: quiz.id, score, total: questions.length }
    );

    res.json({
      score,
      totalQuestions: questions.length,
      percentage: questions.length ? Math.round((score / questions.length) * 100) : 0,
      results,
    });
  })
);

export default router;
