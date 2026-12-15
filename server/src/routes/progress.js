import { Router } from 'express';
import { queryOne, queryAll } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const cutoffIso = new Date(Date.now() - 14 * 86400000).toISOString();

    const courses = await queryAll(
      `SELECT id, title, topic, target_level, total_lessons, completed_lessons, created_at, updated_at
       FROM courses WHERE user_id = ? ORDER BY updated_at DESC`,
      [userId]
    );

    const quizzes = await queryAll(
      `SELECT id, title, topic, difficulty, score, total_questions, completed_at, created_at
       FROM quizzes WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );

    const decks = await queryAll(
      `SELECT fd.id, fd.title, fd.topic,
              COUNT(f.id) as total_cards,
              COALESCE(SUM(CASE WHEN f.mastery_level >= 3 THEN 1 ELSE 0 END), 0) as mastered_cards,
              COALESCE(SUM(f.review_count), 0) as total_reviews
       FROM flashcard_decks fd
       LEFT JOIN flashcards f ON f.deck_id = fd.id
       WHERE fd.user_id = ?
       GROUP BY fd.id, fd.title, fd.topic, fd.created_at
       ORDER BY fd.created_at DESC`,
      [userId]
    );

    const books = await queryAll(
      `SELECT id, title, author, total_pages, reading_progress_page, created_at
       FROM documents WHERE user_id = ? AND doc_type = 'book'
       ORDER BY created_at DESC`,
      [userId]
    );

    const dailyMinutes = await queryAll(
      `SELECT SUBSTR(created_at, 1, 10) as day, SUM(minutes_spent) as minutes, COUNT(*) as actions
       FROM activity_logs
       WHERE user_id = ? AND created_at >= ?
       GROUP BY SUBSTR(created_at, 1, 10)
       ORDER BY day ASC`,
      [userId, cutoffIso]
    );

    const timeline = await queryAll(
      `SELECT id, activity_type, title, minutes_spent, created_at
       FROM activity_logs WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 30`,
      [userId]
    );

    const totals = await queryOne(
      `SELECT COALESCE(SUM(minutes_spent), 0) as total_minutes, COUNT(*) as total_actions
       FROM activity_logs WHERE user_id = ?`,
      [userId]
    );

    res.json({
      overview: {
        streakDays: Number(req.user.streak_days || 1),
        totalStudyMinutes: Number(totals?.total_minutes || 0),
        totalActions: Number(totals?.total_actions || 0),
        coursesCompleted: courses.filter(
          (c) => Number(c.total_lessons) > 0 && Number(c.completed_lessons) >= Number(c.total_lessons)
        ).length,
        totalCourses: courses.length,
        quizzesCompleted: quizzes.filter((q) => q.completed_at).length,
      },
      courses,
      quizzes,
      decks,
      books,
      dailyMinutes: dailyMinutes.map((d) => ({
        day: d.day,
        minutes: Number(d.minutes || 0),
        actions: Number(d.actions || 0),
      })),
      timeline,
    });
  })
);

export default router;
