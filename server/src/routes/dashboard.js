import { Router } from 'express';
import { queryOne, queryAll } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { isOpenAIConfigured } from '../services/openai.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const courseSummary = await queryOne(
      `SELECT COUNT(*) as total_courses,
              COALESCE(SUM(total_lessons), 0) as total_lessons,
              COALESCE(SUM(completed_lessons), 0) as completed_lessons
       FROM courses WHERE user_id = ?`,
      [userId]
    );

    const quizSummary = await queryOne(
      `SELECT COUNT(*) as total_quizzes,
              COUNT(completed_at) as completed_quizzes,
              ROUND(AVG(CASE WHEN total_questions > 0 AND score IS NOT NULL THEN (score * 100.0 / total_questions) END), 1) as avg_score_percent
       FROM quizzes WHERE user_id = ?`,
      [userId]
    );

    const flashcardSummary = await queryOne(
      `SELECT COUNT(DISTINCT fd.id) as total_decks,
              COUNT(f.id) as total_cards,
              COALESCE(SUM(CASE WHEN f.mastery_level >= 3 THEN 1 ELSE 0 END), 0) as mastered_cards
       FROM flashcard_decks fd
       LEFT JOIN flashcards f ON f.deck_id = fd.id
       WHERE fd.user_id = ?`,
      [userId]
    );

    const docSummary = await queryOne(
      `SELECT
         COALESCE(SUM(CASE WHEN doc_type = 'tutor_doc' THEN 1 ELSE 0 END), 0) as uploaded_notes,
         COALESCE(SUM(CASE WHEN doc_type = 'book' THEN 1 ELSE 0 END), 0) as books_count
       FROM documents WHERE user_id = ?`,
      [userId]
    );

    const recentCourses = await queryAll(
      `SELECT id, title, topic, target_level, total_lessons, completed_lessons, updated_at
       FROM courses WHERE user_id = ?
       ORDER BY updated_at DESC LIMIT 4`,
      [userId]
    );

    const recentActivities = await queryAll(
      `SELECT id, activity_type, title, minutes_spent, created_at
       FROM activity_logs WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 8`,
      [userId]
    );

    const minutesTodayRow = await queryOne(
      `SELECT COALESCE(SUM(minutes_spent), 0) as minutes_today
       FROM activity_logs
       WHERE user_id = ? AND SUBSTR(created_at, 1, 10) = ?`,
      [userId, todayPrefix]
    );

    res.json({
      user: req.user,
      aiStatus: {
        openaiConfigured: isOpenAIConfigured(),
      },
      stats: {
        streakDays: Number(req.user.streak_days || 1),
        minutesToday: Number(minutesTodayRow?.minutes_today || 0),
        dailyGoalMinutes: Number(req.user.daily_goal_minutes || 45),
        courses: {
          total: Number(courseSummary?.total_courses || 0),
          totalLessons: Number(courseSummary?.total_lessons || 0),
          completedLessons: Number(courseSummary?.completed_lessons || 0),
        },
        quizzes: {
          total: Number(quizSummary?.total_quizzes || 0),
          completed: Number(quizSummary?.completed_quizzes || 0),
          avgScorePercent: Number(quizSummary?.avg_score_percent || 0),
        },
        flashcards: {
          decks: Number(flashcardSummary?.total_decks || 0),
          totalCards: Number(flashcardSummary?.total_cards || 0),
          masteredCards: Number(flashcardSummary?.mastered_cards || 0),
        },
        library: {
          uploadedNotes: Number(docSummary?.uploaded_notes || 0),
          booksCount: Number(docSummary?.books_count || 0),
        },
      },
      recentCourses,
      recentActivities,
    });
  })
);

export default router;
