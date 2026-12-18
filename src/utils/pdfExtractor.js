import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Validates that a selected/dropped File is a genuine, non-empty PDF under 50 MB.
 */
export async function validatePdfFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const nameLower = (file.name || '').toLowerCase();
  const isPdfExtension = nameLower.endsWith('.pdf');
  const isPdfMime = !file.type || file.type === 'application/pdf' || file.type === 'application/x-pdf';

  if (!isPdfExtension && !isPdfMime) {
    return {
      valid: false,
      error: `Unsupported file "${file.name}". Please upload a valid .pdf tender document.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected PDF file is empty (0 bytes).' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'PDF exceeds the 50 MB size limit. Please upload a smaller tender document.',
    };
  }

  try {
    const headerSlice = await file.slice(0, 8).arrayBuffer();
    const headerText = new TextDecoder('ascii').decode(headerSlice);
    if (!headerText.startsWith('%PDF-')) {
      return {
        valid: false,
        error: `"${file.name}" does not have a valid PDF file header (%PDF-). Please upload an authentic PDF.`,
      };
    }
  } catch {
    return { valid: false, error: 'Unable to read the selected file.' };
  }

  return { valid: true };
}

/**
 * Reconstructs readable lines from pdf.js text items using Y-coordinate grouping.
 */
function itemsToStructuredText(items) {
  if (!Array.isArray(items) || items.length === 0) return '';

  const lines = [];
  let currentLine = [];
  let lastY = null;

  for (const item of items) {
    const str = typeof item.str === 'string' ? item.str : '';
    if (!str.trim() && !item.hasEOL) continue;

    const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
    if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
      if (currentLine.length > 0) {
        lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
        currentLine = [];
      }
    }

    if (str.trim()) {
      currentLine.push(str.trim());
    }
    if (item.hasEOL && currentLine.length > 0) {
      lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
      currentLine = [];
    }
    if (y !== null) {
      lastY = y;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
  }

  return lines.filter(Boolean).join('\n');
}

/**
 * Extracts text page-by-page from a PDF File using pdfjs-dist, preserving page numbers.
 */
export async function extractPdfText(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    if (err && err.name === 'PasswordException') {
      throw new Error('This PDF is password-protected. Please upload an unlocked tender PDF.');
    }
    throw new Error('Could not parse this PDF file. It may be corrupted or unsupported.');
  }

  const totalPages = pdf.numPages;
  const pages = [];
  let totalChars = 0;

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = itemsToStructuredText(content.items);
    totalChars += text.length;
    pages.push({ pageNumber, text });

    if (typeof onProgress === 'function') {
      onProgress({
        currentPage: pageNumber,
        totalPages,
        percent: Math.round((pageNumber / totalPages) * 100),
      });
    }
  }

  if (totalChars < 40) {
    throw new Error(
      'No selectable text was found in this PDF (it appears to be a scanned image PDF). Please upload a text-based tender PDF.'
    );
  }

  return {
    pageCount: totalPages,
    totalChars,
    pages,
  };
}
