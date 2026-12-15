import { queryAll } from '../db/connection.js';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'to', 'of',
  'for', 'with', 'as', 'by', 'from', 'that', 'this', 'it', 'are', 'was', 'were', 'be',
  'have', 'has', 'had', 'do', 'does', 'did', 'what', 'when', 'where', 'how', 'why',
  'who', 'can', 'could', 'would', 'should', 'will', 'about', 'into', 'explain', 'tell',
  'me', 'please', 'give', 'make', 'more', 'very', 'simple', 'easy', 'understand',
  'kya', 'hai', 'kaise', 'aur', 'se', 'mein', 'me', 'ka', 'ki', 'ke', 'ko',
  'bata', 'batao', 'samjha', 'samjhao', 'padh', 'padho', 'iski', 'iska', 'iske',
  'isme', 'ise', 'isne', 'hindi', 'english', 'hinglish', 'simplify', 'translate', 'kar', 'karo',
]);

const META_DOC_TERMS = [
  'summar', 'sumaris', 'sumer', 'overview', 'context', 'explain', 'note', 'document',
  'doc', 'pdf', 'file', 'book', 'chapter', 'topic', 'point', 'highlight', 'detail',
  'content', 'uploaded', 'upload', 'samjha', 'bata', 'padh', 'hindi', 'hinglish',
  'simple', 'easy', 'short', 'brief', 'translat', 'meaning', 'matlab', 'likha',
  'iska', 'iske', 'isme', 'ise', 'puri', 'pura', 'report', 'read', 'tell',
];

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function isFollowUpOrDocOverview(query) {
  const words = (query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return false;

  const contentTokens = tokenize(query);
  if (contentTokens.length === 0) return true;

  const metaHits = words.filter((w) => META_DOC_TERMS.some((stem) => w.includes(stem))).length;
  return metaHits >= 1 && contentTokens.length <= 4;
}

function extractRequestedPageNumbers(query) {
  const matches = [...(query || '').matchAll(/\b(?:page|pg|p\.?)\s*(\d+)\b/gi)];
  return new Set(matches.map((m) => Number(m[1])).filter((n) => n >= 1));
}

export async function retrieveRelevantPages(
  userId,
  query,
  { docId = null, limit = 8, allowDocFallback = false } = {}
) {
  const rows = docId
    ? await queryAll(
        `SELECT dp.document_id, dp.page_number, dp.content, d.title, d.doc_type, d.author, d.created_at
         FROM document_pages dp
         JOIN documents d ON d.id = dp.document_id
         WHERE d.user_id = ? AND d.id = ?
         ORDER BY dp.page_number ASC`,
        [userId, docId]
      )
    : await queryAll(
        `SELECT dp.document_id, dp.page_number, dp.content, d.title, d.doc_type, d.author, d.created_at
         FROM document_pages dp
         JOIN documents d ON d.id = dp.document_id
         WHERE d.user_id = ?
         ORDER BY d.created_at DESC, dp.page_number ASC`,
        [userId]
      );

  if (!rows.length) return [];

  const requestedPages = extractRequestedPageNumbers(query);
  if (requestedPages.size > 0) {
    const exactPageHits = rows
      .filter((r) => requestedPages.has(r.page_number))
      .slice(0, limit)
      .map((r) => formatHit(r, [], 10));
    if (exactPageHits.length > 0) return exactPageHits;
  }

  const tokens = tokenize(query);
  const queryLower = (query || '').toLowerCase().trim();
  const scored = [];

  for (const row of rows) {
    const contentLower = row.content.toLowerCase();
    const titleLower = (row.title || '').toLowerCase();
    let score = 0;
    let matchedTerms = 0;

    if (queryLower.length > 5 && contentLower.includes(queryLower)) {
      score += 8;
    }

    for (const term of tokens) {
      if (titleLower.includes(term)) {
        score += 2.5;
        matchedTerms += 1;
      }

      const regex = new RegExp(`\\b${escapeRegex(term)}`, 'g');
      const matches = contentLower.match(regex);
      if (matches && matches.length > 0) {
        matchedTerms += 1;
        score += Math.min(matches.length, 5) * 1.5;
      } else if (term.length >= 4 && contentLower.includes(term)) {
        matchedTerms += 1;
        score += 1.2;
      }
    }

    if (tokens.length > 0) {
      const coverage = matchedTerms / tokens.length;
      score += coverage * 4;
    }

    if (score >= 1.5 && matchedTerms >= 1) {
      scored.push(formatHit(row, tokens, score));
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (docId) {
    if (scored.length === 0 || isFollowUpOrDocOverview(query)) {
      return rows.slice(0, limit).map((r) => formatHit(r, tokens, 1.0));
    }
    if (scored.length < Math.min(rows.length, 4)) {
      const seenPages = new Set(scored.map((s) => s.pageNumber));
      for (const r of rows) {
        if (scored.length >= limit) break;
        if (!seenPages.has(r.page_number)) {
          scored.push(formatHit(r, tokens, 0.5));
          seenPages.add(r.page_number);
        }
      }
    }
    return scored.slice(0, limit);
  }

  if (scored.length > 0) {
    return scored.slice(0, limit);
  }

  if (allowDocFallback || isFollowUpOrDocOverview(query)) {
    const latestDocId = rows[0].document_id;
    return rows
      .filter((r) => r.document_id === latestDocId)
      .slice(0, limit)
      .map((r) => formatHit(r, tokens, 1.0));
  }

  return [];
}

export async function retrieveRelevantCourseLessons(
  userId,
  query,
  { courseId = null, limit = 6, allowCourseFallback = false } = {}
) {
  const rows = courseId
    ? await queryAll(
        `SELECT cl.id as lesson_id, cl.lesson_index, cl.title as lesson_title, cl.content_markdown,
                cm.module_index, cm.title as module_title,
                c.id as course_id, c.title as course_title, c.topic as course_topic, c.updated_at
         FROM course_lessons cl
         JOIN course_modules cm ON cm.id = cl.module_id
         JOIN courses c ON c.id = cl.course_id
         WHERE c.user_id = ? AND c.id = ?
         ORDER BY cm.module_index ASC, cl.lesson_index ASC`,
        [userId, courseId]
      )
    : await queryAll(
        `SELECT cl.id as lesson_id, cl.lesson_index, cl.title as lesson_title, cl.content_markdown,
                cm.module_index, cm.title as module_title,
                c.id as course_id, c.title as course_title, c.topic as course_topic, c.updated_at
         FROM course_lessons cl
         JOIN course_modules cm ON cm.id = cl.module_id
         JOIN courses c ON c.id = cl.course_id
         WHERE c.user_id = ?
         ORDER BY c.updated_at DESC, cm.module_index ASC, cl.lesson_index ASC`,
        [userId]
      );

  if (!rows.length) return [];

  const modMatch = (query || '').match(/\bmodule\s*(\d+)\b/i);
  const lesMatch = (query || '').match(/\blesson\s*(\d+)(?:\.(\d+))?\b/i);
  if (lesMatch) {
    const mNum = lesMatch[2] ? Number(lesMatch[1]) : null;
    const lNum = lesMatch[2] ? Number(lesMatch[2]) : Number(lesMatch[1]);
    const directHits = rows
      .filter((r) => (mNum ? r.module_index === mNum && r.lesson_index === lNum : r.lesson_index === lNum))
      .slice(0, limit)
      .map((r) => formatCourseHit(r, [], 12));
    if (directHits.length > 0) return directHits;
  }
  if (modMatch) {
    const mNum = Number(modMatch[1]);
    const modHits = rows
      .filter((r) => r.module_index === mNum)
      .slice(0, limit)
      .map((r) => formatCourseHit(r, [], 10));
    if (modHits.length > 0) return modHits;
  }

  const tokens = tokenize(query);
  const queryLower = (query || '').toLowerCase().trim();
  const scored = [];

  for (const row of rows) {
    const text = `${row.course_title} ${row.course_topic} ${row.module_title} ${row.lesson_title} ${row.content_markdown}`.toLowerCase();
    const titleText = `${row.course_title} ${row.course_topic} ${row.module_title} ${row.lesson_title}`.toLowerCase();
    let score = 0;
    let matchedTerms = 0;

    if (queryLower.length > 5 && text.includes(queryLower)) {
      score += 8;
    }

    for (const term of tokens) {
      if (titleText.includes(term)) {
        score += 3;
        matchedTerms += 1;
      } else {
        const regex = new RegExp(`\\b${escapeRegex(term)}`, 'g');
        const matches = text.match(regex);
        if (matches && matches.length > 0) {
          matchedTerms += 1;
          score += Math.min(matches.length, 5) * 1.4;
        } else if (term.length >= 4 && text.includes(term)) {
          matchedTerms += 1;
          score += 1.1;
        }
      }
    }

    if (tokens.length > 0) {
      score += (matchedTerms / tokens.length) * 4;
    }

    if (score >= 1.5 && matchedTerms >= 1) {
      scored.push(formatCourseHit(row, tokens, score));
    }
  }

  scored.sort((a, b) => b.score - a.score);

  if (courseId) {
    if (scored.length === 0 || isFollowUpOrDocOverview(query)) {
      return rows.slice(0, limit).map((r) => formatCourseHit(r, tokens, 1.0));
    }
    return scored.slice(0, limit);
  }

  if (scored.length > 0) {
    return scored.slice(0, limit);
  }

  const mentionsCourse = /\b(course|courses|module|modules|lesson|lessons|syllabus)\b/i.test(query || '');
  if (allowCourseFallback || mentionsCourse) {
    const latestCourseId = rows[0].course_id;
    return rows
      .filter((r) => r.course_id === latestCourseId)
      .slice(0, limit)
      .map((r) => formatCourseHit(r, tokens, 1.0));
  }

  return [];
}

function formatHit(row, tokens, score) {
  return {
    documentId: row.document_id,
    title: row.title,
    docType: row.doc_type,
    author: row.author,
    pageNumber: row.page_number,
    content: row.content,
    snippet: buildSnippet(row.content, tokens),
    score: Number(score.toFixed(2)),
  };
}

function formatCourseHit(row, tokens, score) {
  return {
    type: 'course',
    courseId: row.course_id,
    title: row.course_title,
    topic: row.course_topic,
    moduleIndex: row.module_index,
    moduleTitle: row.module_title,
    lessonIndex: row.lesson_index,
    lessonTitle: row.lesson_title,
    pageNumber: null,
    content: row.content_markdown,
    snippet: buildSnippet(row.content_markdown, tokens),
    score: Number(score.toFixed(2)),
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSnippet(content, tokens) {
  if (!tokens || tokens.length === 0) {
    return content.slice(0, 280).trim() + (content.length > 280 ? '...' : '');
  }
  const lower = content.toLowerCase();
  let bestIdx = 0;
  for (const t of tokens) {
    const idx = lower.indexOf(t);
    if (idx !== -1) {
      bestIdx = Math.max(0, idx - 90);
      break;
    }
  }
  const slice = content.slice(bestIdx, bestIdx + 280).trim();
  return (bestIdx > 0 ? '...' : '') + slice + (bestIdx + 280 < content.length ? '...' : '');
}
