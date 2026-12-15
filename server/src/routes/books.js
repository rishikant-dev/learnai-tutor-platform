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
import { searchOnlineBooks, downloadOnlineBookPages } from '../services/onlineBooks.js';
import { retrieveRelevantPages } from '../services/rag.js';
import { askTutor } from '../services/openai.js';
import { logActivity } from '../services/activity.js';
import { logSecurityEvent } from '../services/audit.js';

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });

const downloadBookSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().max(150).optional().default('Unknown Author'),
  downloadUrl: z.string().url(),
  sourceUrl: z.string().url().optional(),
});

const askBookSchema = z.object({
  question: z.string().trim().min(2).max(1500),
  currentPage: z.number().int().min(1).optional(),
});

const progressSchema = z.object({
  pageNumber: z.number().int().min(1),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const books = await queryAll(
      `SELECT id, title, author, original_filename, size_bytes, total_pages,
              reading_progress_page, source_url, created_at
       FROM documents
       WHERE user_id = ? AND doc_type = 'book'
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ books });
  })
);

router.post(
  '/upload',
  uploadDocumentMiddleware.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('Please attach a PDF or TXT/MD book file.', 400);
    }

    const bookId = crypto.randomUUID();
    const title = (req.body?.title || '').trim() || path.parse(req.file.originalname).name;
    const author = (req.body?.author || '').trim() || 'Uploaded by User';

    let pages;
    try {
      pages = await extractDocumentPages(
        req.file.path,
        req.file.mimetype,
        req.file.originalname
      );
    } catch (err) {
      await fs.unlink(req.file.path).catch(() => {});
      throw new AppError(`Could not parse book file: ${err.message}`, 400);
    }

    await execute(
      `INSERT INTO documents (
        id, user_id, title, original_filename, stored_filename, mime_type,
        size_bytes, total_pages, doc_type, author, reading_progress_page
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'book', ?, 1)`,
      [
        bookId,
        req.user.id,
        title,
        req.file.originalname,
        req.file.filename,
        req.file.mimetype,
        req.file.size,
        pages.length,
        author,
      ]
    );

    for (const p of pages) {
      await execute(
        `INSERT INTO document_pages (id, document_id, page_number, content) VALUES (?, ?, ?, ?)`,
        [crypto.randomUUID(), bookId, p.pageNumber, p.content]
      );
    }

    await logActivity(req.user.id, 'doc_upload', `Added book "${title}" (${pages.length} pages)`, 5, {
      bookId,
    });

    const created = await queryOne('SELECT * FROM documents WHERE id = ?', [bookId]);
    res.status(201).json({
      message: `Book "${title}" uploaded and indexed (${pages.length} pages).`,
      book: created,
    });
  })
);

router.get(
  '/search-online',
  asyncHandler(async (req, res) => {
    const q = (req.query.q || '').toString().trim();
    if (q.length < 2) {
      throw new AppError('Enter at least 2 characters to search online books.', 400);
    }
    const results = await searchOnlineBooks(q);
    res.json({ results });
  })
);

router.post(
  '/download-online',
  validate({ body: downloadBookSchema }),
  asyncHandler(async (req, res) => {
    const { title, author, downloadUrl, sourceUrl } = req.body;

    const { rawText, pages } = await downloadOnlineBookPages(downloadUrl);
    const bookId = crypto.randomUUID();

    await execute(
      `INSERT INTO documents (
        id, user_id, title, original_filename, stored_filename, mime_type,
        size_bytes, total_pages, doc_type, author, source_url, reading_progress_page
      ) VALUES (?, ?, ?, ?, ?, 'text/plain', ?, ?, 'book', ?, ?, 1)`,
      [
        bookId,
        req.user.id,
        title,
        `${title.slice(0, 60)}.txt`,
        `online-${bookId}.txt`,
        Buffer.byteLength(rawText, 'utf8'),
        pages.length,
        author,
        sourceUrl || downloadUrl,
      ]
    );

    for (const p of pages) {
      await execute(
        `INSERT INTO document_pages (id, document_id, page_number, content) VALUES (?, ?, ?, ?)`,
        [crypto.randomUUID(), bookId, p.pageNumber, p.content]
      );
    }

    await logActivity(
      req.user.id,
      'book_read',
      `Downloaded online book "${title}" (${pages.length} pages)`,
      5,
      { bookId }
    );

    const created = await queryOne('SELECT * FROM documents WHERE id = ?', [bookId]);
    res.status(201).json({
      message: `Downloaded "${title}" (${pages.length} pages) into your library!`,
      book: created,
    });
  })
);

router.get(
  '/:id/pages',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const book = await queryOne(
      `SELECT * FROM documents WHERE id = ? AND user_id = ? AND doc_type = 'book'`,
      [req.params.id, req.user.id]
    );

    if (!book) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_BOOK',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted read on book ${req.params.id}`,
      });
      throw new AppError('Book not found.', 404);
    }

    const page = Math.max(
      1,
      Math.min(Number(req.query.page) || book.reading_progress_page || 1, book.total_pages)
    );
    const pageRow = await queryOne(
      'SELECT page_number, content FROM document_pages WHERE document_id = ? AND page_number = ?',
      [book.id, page]
    );

    res.json({
      book,
      currentPage: pageRow || { page_number: page, content: '' },
    });
  })
);

router.patch(
  '/:id/progress',
  validate({ params: idParamSchema, body: progressSchema }),
  asyncHandler(async (req, res) => {
    const book = await queryOne(
      `SELECT id, title, total_pages FROM documents WHERE id = ? AND user_id = ? AND doc_type = 'book'`,
      [req.params.id, req.user.id]
    );

    if (!book) {
      throw new AppError('Book not found.', 404);
    }

    const clampedPage = Math.max(1, Math.min(req.body.pageNumber, book.total_pages));
    await execute('UPDATE documents SET reading_progress_page = ? WHERE id = ? AND user_id = ?', [
      clampedPage,
      book.id,
      req.user.id,
    ]);

    await logActivity(req.user.id, 'book_read', `Read "${book.title}" up to page ${clampedPage}`, 10, {
      bookId: book.id,
      page: clampedPage,
    });

    res.json({ reading_progress_page: clampedPage });
  })
);

router.post(
  '/:id/ask',
  aiRateLimiter,
  validate({ params: idParamSchema, body: askBookSchema }),
  asyncHandler(async (req, res) => {
    const book = await queryOne(
      `SELECT * FROM documents WHERE id = ? AND user_id = ? AND doc_type = 'book'`,
      [req.params.id, req.user.id]
    );

    if (!book) {
      await logSecurityEvent({
        actorUserId: req.user.id,
        eventType: 'IDOR_OR_MISSING_BOOK',
        severity: 'medium',
        path: req.originalUrl,
        ipAddress: req.ip || '',
        details: `Attempted Q&A on book ${req.params.id}`,
      });
      throw new AppError('Book not found.', 404);
    }

    let retrieved = await retrieveRelevantPages(req.user.id, req.body.question, {
      docId: book.id,
      limit: 4,
    });

    if (retrieved.length === 0 && req.body.currentPage) {
      const current = await queryOne(
        'SELECT page_number, content FROM document_pages WHERE document_id = ? AND page_number = ?',
        [book.id, req.body.currentPage]
      );
      if (current) {
        retrieved = [
          {
            documentId: book.id,
            title: book.title,
            docType: 'book',
            author: book.author,
            pageNumber: current.page_number,
            content: current.content,
            snippet: current.content.slice(0, 260),
            score: 1.0,
          },
        ];
      }
    }

    const answer = await askTutor({
      query: req.body.question,
      retrievedPages: retrieved,
      preferredStyle: req.user.preferred_style,
      forceOnlineSearch: retrieved.length === 0,
    });

    await logActivity(
      req.user.id,
      'tutor_chat',
      `Asked about book "${book.title}": "${req.body.question.slice(0, 42)}"`,
      5,
      { bookId: book.id }
    );

    res.json(answer);
  })
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const book = await queryOne(
      `SELECT id, stored_filename FROM documents WHERE id = ? AND user_id = ? AND doc_type = 'book'`,
      [req.params.id, req.user.id]
    );

    if (!book) {
      throw new AppError('Book not found.', 404);
    }

    await execute('DELETE FROM documents WHERE id = ? AND user_id = ?', [book.id, req.user.id]);
    if (book.stored_filename && !book.stored_filename.startsWith('online-')) {
      await fs.unlink(path.join(env.UPLOAD_DIR, book.stored_filename)).catch(() => {});
    }

    res.json({ message: 'Book removed from library.' });
  })
);

export default router;
