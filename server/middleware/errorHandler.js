/**
 * One shared error format for the whole API:
 *   { error: "What went wrong", hint: "What the user can do about it" }
 *
 * Throw `new AppError(400, "message", "hint")` anywhere in a route and
 * this middleware turns it into a clean JSON response.
 */
import multer from 'multer';

export class AppError extends Error {
  constructor(status, message, hint = '') {
    super(message);
    this.status = status;
    this.hint = hint;
  }
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Our own errors: we already know the status and the message.
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, hint: err.hint });
  }

  // File upload errors (file too large, etc.)
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res.status(400).json({
      error: tooBig ? 'The PDF is too large (max 10 MB).' : `Upload error: ${err.message}`,
      hint: tooBig ? 'Try a smaller or compressed PDF.' : 'Please try uploading the file again.',
    });
  }

  // Mongoose validation (missing or wrong fields)
  if (err.name === 'ValidationError') {
    const fields = Object.keys(err.errors).join(', ');
    return res.status(400).json({ error: `Invalid or missing fields: ${fields}`, hint: 'Check the form and try again.' });
  }

  // Duplicate paper (unique index on university + subject + year + session)
  if (err.code === 11000) {
    return res.status(409).json({
      error: 'A paper for this subject, year and session already exists.',
      hint: 'Delete the old paper first, or use a different session name (for example "Back Paper").',
    });
  }

  // Anything else: log it, but do not leak internal details to the user.
  console.error('[error]', err);
  return res.status(500).json({ error: 'Something went wrong on the server.', hint: 'Please try again in a moment.' });
}
