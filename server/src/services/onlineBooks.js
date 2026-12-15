import { AppError } from '../middleware/errorHandler.js';
import { paginatePlainText } from './pdfParser.js';

/**
 * Searches Gutendex (Project Gutenberg full-text books) and Open Library.
 * Returns normalized book candidates with direct download availability flags.
 */
export async function searchOnlineBooks(query) {
  const q = encodeURIComponent(query.trim());
  const results = [];

  const [gutendexRes, openLibRes] = await Promise.allSettled([
    fetchJsonWithTimeout(`https://gutendex.com/books/?search=${q}`, 9000),
    fetchJsonWithTimeout(`https://openlibrary.org/search.json?q=${q}&limit=10`, 9000),
  ]);

  if (gutendexRes.status === 'fulfilled' && Array.isArray(gutendexRes.value?.results)) {
    for (const book of gutendexRes.value.results.slice(0, 8)) {
      const formats = book.formats || {};
      const textUrl =
        formats['text/plain; charset=utf-8'] ||
        formats['text/plain; charset=us-ascii'] ||
        formats['text/plain'] ||
        null;
      const htmlUrl = formats['text/html'] || null;

      if (!textUrl) continue;

      results.push({
        externalId: `gutenberg-${book.id}`,
        provider: 'Project Gutenberg',
        title: book.title,
        author: (book.authors || []).map((a) => a.name).join(', ') || 'Unknown Author',
        subjects: (book.subjects || []).slice(0, 3),
        downloadCount: book.download_count || 0,
        downloadable: true,
        downloadUrl: textUrl,
        sourceUrl: htmlUrl || `https://www.gutenberg.org/ebooks/${book.id}`,
        format: 'TXT (Full Book)',
      });
    }
  }

  if (openLibRes.status === 'fulfilled' && Array.isArray(openLibRes.value?.docs)) {
    for (const doc of openLibRes.value.docs.slice(0, 6)) {
      const iaId = Array.isArray(doc.ia) ? doc.ia[0] : null;
      const olKey = doc.key || '';
      const hasFullText = Boolean(iaId && doc.public_scan_b);

      results.push({
        externalId: `ol-${olKey.replace(/\W+/g, '-')}`,
        provider: 'Open Library',
        title: doc.title,
        author: (doc.author_name || []).join(', ') || 'Unknown Author',
        subjects: (doc.subject || []).slice(0, 3),
        firstPublishYear: doc.first_publish_year || null,
        downloadable: hasFullText,
        downloadUrl: hasFullText ? `https://archive.org/download/${iaId}/${iaId}_djvu.txt` : null,
        sourceUrl: `https://openlibrary.org${olKey}`,
        format: hasFullText ? 'TXT (Public Scan)' : 'Reference Preview',
      });
    }
  }

  return results;
}

/**
 * Downloads an online full-text book safely (only from allowlisted public book domains).
 */
export async function downloadOnlineBookPages(downloadUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(downloadUrl);
  } catch {
    throw new AppError('Invalid book download URL.', 400);
  }

  const allowedHosts = ['www.gutenberg.org', 'gutenberg.org', 'archive.org'];
  if (parsedUrl.protocol !== 'https:' || !allowedHosts.some((h) => parsedUrl.hostname === h || parsedUrl.hostname.endsWith(`.${h}`))) {
    throw new AppError('Download URL is outside allowed open-access book repositories.', 403);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(downloadUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'LearnAI/1.0 (Educational Reader)' },
    });
    if (!response.ok) {
      throw new AppError(`Book repository returned HTTP ${response.status}`, 502);
    }

    const text = await response.text();
    if (!text || text.trim().length < 100) {
      throw new AppError('Downloaded book content was empty or unavailable.', 502);
    }

    // Cap overly massive dumps cleanly while keeping full chapters intact
    const cappedText = text.slice(0, 1_500_000);
    const pages = paginatePlainText(cappedText);
    return { rawText: cappedText, pages };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJsonWithTimeout(url, ms) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}
