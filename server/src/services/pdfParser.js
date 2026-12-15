import fs from 'node:fs/promises';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const CHARS_PER_TEXT_PAGE = 1800;

/**
 * Extracts text page-by-page from PDF, TXT, MD, CSV, or JSON files.
 * Returns an array of { pageNumber: number, content: string }.
 */
export async function extractDocumentPages(filePath, mimeType, originalFilename = '') {
  const ext = path.extname(originalFilename || filePath).toLowerCase();

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    return extractPdfPages(filePath);
  }

  const rawText = await fs.readFile(filePath, 'utf8');
  return paginatePlainText(rawText);
}

async function extractPdfPages(filePath) {
  const buffer = await fs.readFile(filePath);
  const data = new Uint8Array(buffer);

  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    disableFontFace: true,
    verbosity: 0,
  });

  const pdf = await loadingTask.promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const strings = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);

    const cleaned = strings
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    pages.push({
      pageNumber: i,
      content: cleaned || `[Page ${i} contains non-text or scanned content]`,
    });
  }

  if (pages.length === 0) {
    return [{ pageNumber: 1, content: '[Empty PDF document]' }];
  }

  return pages;
}

export function paginatePlainText(rawText) {
  const normalized = (rawText || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [{ pageNumber: 1, content: '[Empty document]' }];
  }

  const paragraphs = normalized.split(/\n{2,}/);
  const pages = [];
  let current = '';
  let pageNumber = 1;

  for (const para of paragraphs) {
    if (current.length + para.length + 2 > CHARS_PER_TEXT_PAGE && current.length > 0) {
      pages.push({ pageNumber, content: current.trim() });
      pageNumber += 1;
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }

  if (current.trim()) {
    pages.push({ pageNumber, content: current.trim() });
  }

  return pages;
}
