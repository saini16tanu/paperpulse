/**
 * PDF text extraction.
 *
 * pdf-parse can only read PDFs that contain real text. A scanned or photo
 * PDF is just images, so we get almost no text back. We detect that and
 * return a clear error instead of saving an empty paper.
 */
import { PDFParse } from 'pdf-parse';
import { AppError } from '../middleware/errorHandler.js';

// A real question paper has hundreds of characters. Less than this
// almost always means a scanned/blurry PDF.
const MIN_TEXT_LENGTH = 200;

export async function extractText(buffer) {
  // Quick check: every PDF file starts with "%PDF".
  if (!buffer || buffer.subarray(0, 4).toString() !== '%PDF') {
    throw new AppError(400, 'This file is not a valid PDF.', 'Please upload the question paper as a .pdf file.');
  }

  const parser = new PDFParse({ data: buffer });
  let result;
  try {
    result = await parser.getText();
  } catch (err) {
    throw new AppError(
      422,
      'Could not read this PDF. It may be damaged or password protected.',
      'Try downloading the paper again, or remove the password and re-upload.'
    );
  } finally {
    await parser.destroy().catch(() => {});
  }

  // Clean the text: remove page markers added by pdf-parse and extra blank lines.
  const text = (result.text || '')
    .replace(/^-- \d+ of \d+ --$/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Count only letters, so a page full of symbols does not pass the check.
  const letters = (text.match(/[a-zA-Z]/g) || []).length;
  if (letters < MIN_TEXT_LENGTH) {
    throw new AppError(
      422,
      'Very little text was found in this PDF. It looks like a scanned or blurry image.',
      'Please upload a text-based PDF (one where you can select the text), or a clearer copy.'
    );
  }

  return { text, pages: result.total };
}
