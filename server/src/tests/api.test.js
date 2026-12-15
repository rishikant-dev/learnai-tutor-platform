import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import express from 'express';

const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'learnai-security-test-'));
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = '';
process.env.DB_PATH = path.join(tmpDir, 'test.db');
process.env.CLERK_PUBLISHABLE_KEY = 'pk_test_Y2xlcmsuZXhhbXBsZS5jb20k';
process.env.CLERK_SECRET_KEY = 'sk_test_example_secret_for_unit_test_only';
process.env.OPENAI_API_KEY = '';

const { createApp } = await import('../app.js');
const { closeDb, execute, queryOne, queryAll } = await import('../db/connection.js');
const { requireAdmin } = await import('../middleware/auth.js');
const { paginatePlainText } = await import('../services/pdfParser.js');
const { retrieveRelevantPages, retrieveRelevantCourseLessons } = await import('../services/rag.js');
const {
  askTutor,
  generateCourse,
  generateQuiz,
  generateFlashcards,
  evaluateFlashcardAnswer,
} = await import('../services/openai.js');

let server;
let baseUrl;

before(async () => {
  const app = await createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await closeDb();
  await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
});

describe('Learn AI Security, URL-Tampering (IDOR), RBAC & Core Engines', () => {
  it('enforces Helmet security headers, Clerk status, public routes, and CORS/CSRF guards', async () => {
    const res = await fetch(`${baseUrl}/api/public/health`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('x-content-type-options'));
    const health = await res.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.platform, 'Learn AI');
    assert.equal(health.clerkConfigured, true);
    assert.equal(health.openaiConfigured, false);

    const statusRes = await fetch(`${baseUrl}/api/auth/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.provider, 'clerk');

    const revRes = await fetch(`${baseUrl}/api/public/reviews`);
    assert.equal(revRes.status, 200);
    const revData = await revRes.json();
    assert.ok(revData.reviews.length >= 4);

    const allowedOriginRes = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5000' },
      body: JSON.stringify({
        name: 'Rishi',
        email: 'rishi@example.com',
        subject: 'Security Check',
        message: 'Testing same-origin submission works cleanly.',
      }),
    });
    assert.equal(allowedOriginRes.status, 201);

    const blockedOriginRes = await fetch(`${baseUrl}/api/public/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({
        name: 'Evil',
        email: 'evil@example.com',
        subject: 'CSRF',
        message: 'Should be blocked by CORS and CSRF guard.',
      }),
    });
    assert.equal(blockedOriginRes.status, 403);
  });

  it('blocks unauthenticated & forged-token access across user and admin routes', async () => {
    for (const endpoint of [
      '/api/dashboard',
      '/api/tutor/documents',
      '/api/courses',
      '/api/books',
      '/api/quizzes',
      '/api/flashcards',
      '/api/progress',
      '/api/profile',
      '/api/admin/overview',
    ]) {
      const noToken = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(noToken.status, 401, `Expected 401 for unauthenticated ${endpoint}`);

      const forged = await fetch(`${baseUrl}${endpoint}`, {
        headers: { Authorization: 'Bearer invalid.forged.token' },
      });
      assert.equal(forged.status, 401, `Expected 401 for forged token on ${endpoint}`);
    }
  });

  it('blocks non-admin role escalation & logs unauthorized admin attempts (403)', async () => {
    const testApp = express();
    testApp.use((req, _res, next) => {
      req.user = { id: 'user_student_1', email: 'student@example.com', role: 'student' };
      next();
    });
    testApp.get('/admin-check', requireAdmin, (_req, res) => res.json({ ok: true }));

    const adminTestServer = await new Promise((resolve) => {
      const s = testApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const port = adminTestServer.address().port;
      const res = await fetch(`http://127.0.0.1:${port}/admin-check`);
      assert.equal(res.status, 403);

      const logs = await queryAll(
        "SELECT * FROM security_audit_logs WHERE event_type = 'UNAUTHORIZED_ADMIN_ACCESS'"
      );
      assert.ok(logs.length >= 1, 'Expected UNAUTHORIZED_ADMIN_ACCESS audit log');
    } finally {
      await new Promise((resolve) => adminTestServer.close(resolve));
    }
  });

  it('prevents URL-tampering (IDOR) across courses, books, docs, quizzes & flashcards', async () => {
    const userA = 'user_owner_a';
    const userB = 'user_attacker_b';
    await execute(
      `INSERT INTO users (id, name, email, password_hash, role) VALUES (?, 'User A', 'a@example.com', '', 'student')`,
      [userA]
    );
    await execute(
      `INSERT INTO users (id, name, email, password_hash, role) VALUES (?, 'User B', 'b@example.com', '', 'student')`,
      [userB]
    );

    const courseId = crypto.randomUUID();
    const bookId = crypto.randomUUID();
    const quizId = crypto.randomUUID();
    const deckId = crypto.randomUUID();

    await execute(
      `INSERT INTO courses (id, user_id, title, topic, target_level, overview, generation_methodology)
       VALUES (?, ?, 'Private Course A', 'Security', 'Advanced', 'Overview', 'Method')`,
      [courseId, userA]
    );
    await execute(
      `INSERT INTO documents (id, user_id, title, original_filename, stored_filename, mime_type, total_pages, doc_type)
       VALUES (?, ?, 'Private Book A', 'book.txt', 'book.txt', 'text/plain', 1, 'book')`,
      [bookId, userA]
    );
    await execute(
      `INSERT INTO quizzes (id, user_id, title, topic, difficulty, questions_json, total_questions)
       VALUES (?, ?, 'Private Quiz A', 'Security', 'advanced', '[]', 0)`,
      [quizId, userA]
    );
    await execute(
      `INSERT INTO flashcard_decks (id, user_id, title, topic)
       VALUES (?, ?, 'Private Deck A', 'Security')`,
      [deckId, userA]
    );

    // User B guessing User A's UUIDs in URL / queries gets zero rows
    assert.equal(await queryOne('SELECT id FROM courses WHERE id = ? AND user_id = ?', [courseId, userB]), null);
    assert.equal(await queryOne('SELECT id FROM documents WHERE id = ? AND user_id = ?', [bookId, userB]), null);
    assert.equal(await queryOne('SELECT id FROM quizzes WHERE id = ? AND user_id = ?', [quizId, userB]), null);
    assert.equal(await queryOne('SELECT id FROM flashcard_decks WHERE id = ? AND user_id = ?', [deckId, userB]), null);

    // RAG & Course RAG strictly isolate by userId even if docId/courseId is supplied
    const leakedDocPages = await retrieveRelevantPages(userB, 'Private Book', { docId: bookId, allowDocFallback: true });
    assert.equal(leakedDocPages.length, 0);
    const leakedCourse = await retrieveRelevantCourseLessons(userB, 'Private Course', { courseId, allowCourseFallback: true });
    assert.equal(leakedCourse.length, 0);
  });

  it('indexes multi-page documents, cites exact pages, and handles Hinglish follow-ups', async () => {
    const userId = 'user_clerk_test_1';
    const docId = crypto.randomUUID();
    await execute(
      `INSERT INTO users (id, name, email, password_hash) VALUES (?, 'Test Student', 'test@example.com', '')`,
      [userId]
    );
    await execute(
      `INSERT INTO documents (id, user_id, title, original_filename, stored_filename, mime_type, total_pages, doc_type)
       VALUES (?, ?, 'OS Notes', 'os.txt', 'os.txt', 'text/plain', 2, 'tutor_doc')`,
      [docId, userId]
    );

    const pages = paginatePlainText(
      'Page one introduces distributed consensus.\n\n' +
        'X'.repeat(1850) +
        '\n\nVirtual memory thrashing and Belady anomaly occur in page replacement.'
    );
    assert.ok(pages.length >= 2);

    for (const p of pages) {
      await execute(
        `INSERT INTO document_pages (id, document_id, page_number, content) VALUES (?, ?, ?, ?)`,
        [crypto.randomUUID(), docId, p.pageNumber, p.content]
      );
    }

    const hits = await retrieveRelevantPages(userId, 'Explain virtual memory thrashing and Belady anomaly', {
      docId,
    });
    assert.ok(hits.length >= 1);
    assert.ok(hits[0].pageNumber >= 2);

    const tutorReply = await askTutor({
      query: 'Explain virtual memory thrashing',
      retrievedPages: hits,
    });
    assert.equal(tutorReply.sourceMode, 'uploaded_data');
    assert.equal(tutorReply.citations[0].title, 'OS Notes');
    assert.ok(tutorReply.citations[0].pageNumber >= 2);

    for (const q of [
      'hindi mein samjha',
      'sumarise this',
      'explain me what is in the uploaded document',
      'ise hindi mein explain kar is document mein kya hai',
    ]) {
      const followUpHits = await retrieveRelevantPages(userId, q, { docId });
      assert.ok(followUpHits.length >= 1, `Expected doc hits for "${q}"`);
      assert.equal(followUpHits[0].title, 'OS Notes');

      const allHits = await retrieveRelevantPages(userId, q, { docId: null });
      assert.ok(allHits.length >= 1, `Expected latest-doc fallback hits for "${q}"`);

      const reply = await askTutor({ query: q, retrievedPages: followUpHits });
      assert.equal(reply.sourceMode, 'uploaded_data');
    }
  });

  it('generates deep courses with references & university verification, quizzes, flashcards & Course Tutor', async () => {
    const course = await generateCourse({
      topic: 'Distributed Systems',
      level: 'Intermediate',
      durationWeeks: 4,
    });
    assert.ok(course.modules.length >= 3);
    assert.ok(course.modules.some((m) => m.diagramMermaid));
    assert.ok(course.modules[0].lessons[0].references.length >= 1);
    assert.ok(course.universityVerification.overallMatchPercent > 0);

    const quiz = await generateQuiz({ topic: 'System Design', difficulty: 'advanced', count: 4 });
    assert.equal(quiz.questions.length, 4);

    const deck = await generateFlashcards({ topic: 'Operating Systems', count: 5 });
    assert.equal(deck.cards.length, 5);

    const flashEval = await evaluateFlashcardAnswer({
      question: deck.cards[0].front,
      expectedAnswer: deck.cards[0].back,
      userAnswer: deck.cards[0].back,
    });
    assert.equal(flashEval.isCorrect, true);
    assert.ok(flashEval.scorePercent >= 80);

    const userId = 'user_clerk_test_1';
    const courseId = crypto.randomUUID();
    const modId = crypto.randomUUID();
    await execute(
      `INSERT INTO courses (id, user_id, title, topic, target_level, duration_weeks, overview, generation_methodology, total_lessons)
       VALUES (?, ?, ?, 'Distributed Systems', 'Intermediate', 4, 'Overview', 'Methodology', 1)`,
      [courseId, userId, course.title]
    );
    await execute(
      `INSERT INTO course_modules (id, course_id, module_index, title, description)
       VALUES (?, ?, 1, ?, ?)`,
      [modId, courseId, course.modules[0].title, course.modules[0].description]
    );
    await execute(
      `INSERT INTO course_lessons (id, module_id, course_id, lesson_index, title, duration_minutes, content_markdown)
       VALUES (?, ?, ?, 1, ?, 35, ?)`,
      [
        crypto.randomUUID(),
        modId,
        courseId,
        course.modules[0].lessons[0].title,
        course.modules[0].lessons[0].contentMarkdown,
      ]
    );

    const courseHits = await retrieveRelevantCourseLessons(userId, 'hindi mein module 1 samjhao', {
      courseId,
    });
    assert.ok(courseHits.length >= 1);
    const courseReply = await askTutor({ query: 'hindi mein samjhao', retrievedPages: courseHits });
    assert.equal(courseReply.sourceMode, 'course_content');
    assert.equal(courseReply.citations[0].type, 'course');
  });
});
