import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { queryOne, queryAll, execute } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { generateFlashcards, evaluateFlashcardAnswer } from '../services/openai.js';
import { retrieveRelevantPages } from '../services/rag.js';
import { logActivity } from '../services/activity.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });
const cardParamsSchema = z.object({
  deckId: z.string().uuid(),
  cardId: z.string().uuid(),
});

const generateDeckSchema = z.object({
  topic: z.string().trim().min(2).max(150),
  count: z.number().int().min(3).max(20).default(8),
  docId: z.string().uuid().optional(),
});

const reviewCardSchema = z.object({
  rating: z.enum(['again', 'good', 'easy']),
});

const checkAnswerSchema = z.object({
  userAnswer: z.string().trim().min(1, 'Please enter your answer').max(1500),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const decks = await queryAll(
      `SELECT fd.id, fd.user_id, fd.title, fd.topic, fd.source_type, fd.source_id, fd.created_at,
              COUNT(f.id) as total_cards,
              COALESCE(SUM(CASE WHEN f.mastery_level >= 3 THEN 1 ELSE 0 END), 0) as mastered_cards
       FROM flashcard_decks fd
       LEFT JOIN flashcards f ON f.deck_id = fd.id
       WHERE fd.user_id = ?
       GROUP BY fd.id, fd.user_id, fd.title, fd.topic, fd.source_type, fd.source_id, fd.created_at
       ORDER BY fd.created_at DESC`,
      [req.user.id]
    );

    res.json({ decks });
  })
);

router.post(
  '/generate',
  aiRateLimiter,
  validate({ body: generateDeckSchema }),
  asyncHandler(async (req, res) => {
    const { topic, count, docId } = req.body;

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
          details: `Attempted flashcard generation from doc ${docId}`,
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

    const generated = await generateFlashcards({ topic, count, contextText });
    const deckId = crypto.randomUUID();
    const cards = generated.cards || [];

    await execute(
      `INSERT INTO flashcard_decks (id, user_id, title, topic, source_type, source_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        deckId,
        req.user.id,
        generated.title || `${topic} Flashcards`,
        topic,
        docId ? 'document' : 'topic',
        docId || null,
      ]
    );

    for (const c of cards) {
      await execute(
        `INSERT INTO flashcards (id, deck_id, front, back, hint, source_reference)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          deckId,
          c.front,
          c.back,
          c.hint || '',
          c.sourceReference || topic,
        ]
      );
    }

    await logActivity(
      req.user.id,
      'flashcard_review',
      `Created flashcard deck "${generated.title || topic}" (${cards.length} cards)`,
      5,
      { deckId }
    );

    const deck = await queryOne('SELECT * FROM flashcard_decks WHERE id = ?', [deckId]);
    const savedCards = await queryAll('SELECT * FROM flashcards WHERE deck_id = ?', [deckId]);

    res.status(201).json({
      deck,
      cards: savedCards,
      demoMode: Boolean(generated.demoMode),
    });
  })
);

router.get(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deck = await queryOne(
      'SELECT * FROM flashcard_decks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (!deck) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_DECK',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted GET on deck ${req.params.id}`,
      });
      throw new AppError('Flashcard deck not found.', 404);
    }

    const cards = await queryAll('SELECT * FROM flashcards WHERE deck_id = ?', [deck.id]);
    res.json({ deck, cards });
  })
);

router.post(
  '/:deckId/cards/:cardId/review',
  validate({ params: cardParamsSchema, body: reviewCardSchema }),
  asyncHandler(async (req, res) => {
    const card = await queryOne(
      `SELECT f.* FROM flashcards f
       JOIN flashcard_decks fd ON fd.id = f.deck_id
       WHERE f.id = ? AND f.deck_id = ? AND fd.user_id = ?`,
      [req.params.cardId, req.params.deckId, req.user.id]
    );

    if (!card) {
      throw new AppError('Flashcard not found.', 404);
    }

    let nextMastery = card.mastery_level || 0;
    let daysUntilNext = 1;
    if (req.body.rating === 'again') {
      nextMastery = Math.max(0, nextMastery - 1);
      daysUntilNext = 0;
    } else if (req.body.rating === 'good') {
      nextMastery = Math.min(5, nextMastery + 1);
      daysUntilNext = Math.max(1, nextMastery * 2);
    } else {
      nextMastery = Math.min(5, nextMastery + 2);
      daysUntilNext = Math.max(2, nextMastery * 3);
    }

    const nextReviewAt = new Date(Date.now() + daysUntilNext * 86400000).toISOString();
    await execute(
      `UPDATE flashcards SET mastery_level = ?, review_count = review_count + 1, next_review_at = ? WHERE id = ?`,
      [nextMastery, nextReviewAt, card.id]
    );

    await logActivity(req.user.id, 'flashcard_review', `Reviewed flashcard (${req.body.rating})`, 2, {
      deckId: req.params.deckId,
    });

    const updated = await queryOne('SELECT * FROM flashcards WHERE id = ?', [card.id]);
    res.json({ card: updated });
  })
);

router.post(
  '/:deckId/cards/:cardId/check-answer',
  aiRateLimiter,
  validate({ params: cardParamsSchema, body: checkAnswerSchema }),
  asyncHandler(async (req, res) => {
    const card = await queryOne(
      `SELECT f.* FROM flashcards f
       JOIN flashcard_decks fd ON fd.id = f.deck_id
       WHERE f.id = ? AND f.deck_id = ? AND fd.user_id = ?`,
      [req.params.cardId, req.params.deckId, req.user.id]
    );

    if (!card) {
      throw new AppError('Flashcard not found.', 404);
    }

    const evaluation = await evaluateFlashcardAnswer({
      question: card.front,
      expectedAnswer: card.back,
      userAnswer: req.body.userAnswer,
    });

    res.json({
      evaluation,
      expectedAnswer: card.back,
    });
  })
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const del = await execute('DELETE FROM flashcard_decks WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (del.changes === 0) {
      throw new AppError('Deck not found.', 404);
    }
    res.json({ message: 'Flashcard deck deleted.' });
  })
);

export default router;
