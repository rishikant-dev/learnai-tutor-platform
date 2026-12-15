import crypto from 'node:crypto';
import {
  initConnection,
  getDbDriver,
  execRaw,
  queryOne,
  execute,
  getLegacySqliteIfExists,
} from './connection.js';

/**
 * Initializes all tables, indexes, audit logs, and initial seed data
 * across PostgreSQL (primary) or SQLite (local fallback).
 */
export async function initDatabase() {
  const driver = await initConnection();

  await execRaw(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student',
      bio TEXT NOT NULL DEFAULT '',
      education_level TEXT NOT NULL DEFAULT 'Undergraduate',
      learning_goal TEXT NOT NULL DEFAULT 'Master full-stack engineering & AI systems',
      preferred_style TEXT NOT NULL DEFAULT 'Visual & Diagram-First',
      avatar_color TEXT NOT NULL DEFAULT '#6366f1',
      daily_goal_minutes INTEGER NOT NULL DEFAULT 45,
      streak_days INTEGER NOT NULL DEFAULT 1,
      last_active_date TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'received',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      total_pages INTEGER NOT NULL DEFAULT 1,
      doc_type TEXT NOT NULL CHECK (doc_type IN ('tutor_doc', 'book')),
      author TEXT NOT NULL DEFAULT 'Uploaded by User',
      source_url TEXT,
      reading_progress_page INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS document_pages (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      page_number INTEGER NOT NULL,
      content TEXT NOT NULL,
      UNIQUE(document_id, page_number)
    );

    CREATE INDEX IF NOT EXISTS idx_doc_pages_doc_id ON document_pages(document_id, page_number);

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      target_level TEXT NOT NULL,
      duration_weeks INTEGER NOT NULL DEFAULT 4,
      overview TEXT NOT NULL,
      generation_methodology TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      university_verification_json TEXT NOT NULL DEFAULT '{}',
      total_lessons INTEGER NOT NULL DEFAULT 0,
      completed_lessons INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS course_modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      module_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      diagram_mermaid TEXT,
      diagram_caption TEXT
    );

    CREATE TABLE IF NOT EXISTS course_lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      lesson_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 20,
      content_markdown TEXT NOT NULL,
      key_takeaways_json TEXT NOT NULL DEFAULT '[]',
      figure_mermaid TEXT,
      figure_caption TEXT,
      references_json TEXT NOT NULL DEFAULT '[]',
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS tutor_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      context_doc_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
      context_course_id TEXT REFERENCES courses(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tutor_messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES tutor_sessions(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      citations_json TEXT NOT NULL DEFAULT '[]',
      source_mode TEXT NOT NULL DEFAULT 'uploaded_data',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL CHECK (difficulty IN ('beginner', 'intermediate', 'advanced', 'exam')),
      source_type TEXT NOT NULL DEFAULT 'topic',
      source_id TEXT,
      questions_json TEXT NOT NULL,
      user_answers_json TEXT,
      score INTEGER,
      total_questions INTEGER NOT NULL,
      completed_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS flashcard_decks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'topic',
      source_id TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS flashcards (
      id TEXT PRIMARY KEY,
      deck_id TEXT NOT NULL REFERENCES flashcard_decks(id) ON DELETE CASCADE,
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      hint TEXT DEFAULT '',
      source_reference TEXT DEFAULT '',
      mastery_level INTEGER NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      next_review_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_type TEXT NOT NULL,
      title TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      minutes_spent INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_activity_user_date ON activity_logs(user_id, created_at);

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      path TEXT NOT NULL DEFAULT '',
      ip_address TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  if (driver === 'sqlite') {
    await runSqliteColumnMigrations();
  }

  if (driver === 'postgres') {
    await migrateLegacySqliteToPostgres();
  }

  await seedInitialReviews();
}

async function runSqliteColumnMigrations() {
  const { queryAll } = await import('./connection.js');
  const lessonCols = await queryAll('PRAGMA table_info(course_lessons)');
  if (!lessonCols.some((c) => c.name === 'references_json')) {
    await execRaw("ALTER TABLE course_lessons ADD COLUMN references_json TEXT NOT NULL DEFAULT '[]';");
  }
  const sessionCols = await queryAll('PRAGMA table_info(tutor_sessions)');
  if (!sessionCols.some((c) => c.name === 'context_course_id')) {
    await execRaw('ALTER TABLE tutor_sessions ADD COLUMN context_course_id TEXT;');
  }
}

async function migrateLegacySqliteToPostgres() {
  const existingUsers = await queryOne('SELECT COUNT(*) as count FROM users');
  if (Number(existingUsers?.count || 0) > 0) return;

  const legacy = getLegacySqliteIfExists();
  if (!legacy) return;

  try {
    const tablesInOrder = [
      'users',
      'contact_messages',
      'reviews',
      'documents',
      'document_pages',
      'courses',
      'course_modules',
      'course_lessons',
      'tutor_sessions',
      'tutor_messages',
      'quizzes',
      'flashcard_decks',
      'flashcards',
      'activity_logs',
    ];

    for (const table of tablesInOrder) {
      const exists = legacy
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
        .get(table);
      if (!exists) continue;

      const rows = legacy.prepare(`SELECT * FROM ${table}`).all();
      for (const row of rows) {
        const cols = Object.keys(row);
        const placeholders = cols.map(() => '?').join(', ');
        const vals = cols.map((c) => row[c]);
        await execute(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
          vals
        );
      }
    }
    console.log('[Learn AI] Migrated existing local SQLite data into PostgreSQL safely.');
  } catch (err) {
    console.warn('[Learn AI] Legacy SQLite migration skipped:', err.message);
  } finally {
    legacy.close();
  }
}

async function seedInitialReviews() {
  const countRow = await queryOne('SELECT COUNT(*) as count FROM reviews');
  if (countRow && Number(countRow.count) > 0) return;

  const initialReviews = [
    {
      author_name: 'Aarav Sharma',
      author_role: 'Computer Science Senior, IIT Delhi',
      rating: 5,
      title: 'Page-exact citations saved me hours during finals',
      comment:
        'I uploaded my 400-page Operating Systems textbook and asked the AI Tutor about virtual memory thrashing. It cited exact page numbers 184-187 and even verified my generated course against MIT 6.828!',
    },
    {
      author_name: 'Priya Nair',
      author_role: 'ML Engineer & Self-Learner',
      rating: 5,
      title: 'Courses feel like real textbooks with university benchmarks',
      comment:
        'The Course Generator builds deep lessons with worked examples, references, and shows how closely the curriculum aligns with Stanford CS229. Marking lessons complete keeps me consistent.',
    },
    {
      author_name: 'Marcus Vance',
      author_role: 'Medical Student',
      rating: 5,
      title: 'Liquid Glass UI makes late-night study sessions effortless',
      comment:
        'Reading downloaded open-access textbooks right next to the AI Tutor and turning tricky chapters into quizzes and interactive flashcards in one click is unmatched.',
    },
    {
      author_name: 'Sneha Kulkarni',
      author_role: 'Data Science Graduate Student',
      rating: 5,
      title: 'Transparent online sources when notes are missing',
      comment:
        'Whenever my uploaded PDFs do not cover a question, the tutor explicitly switches to verified online sources and lists every URL clearly instead of guessing.',
    },
  ];

  for (const r of initialReviews) {
    await execute(
      `INSERT INTO reviews (id, author_name, author_role, rating, title, comment, verified)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [crypto.randomUUID(), r.author_name, r.author_role, r.rating, r.title, r.comment]
    );
  }
}
