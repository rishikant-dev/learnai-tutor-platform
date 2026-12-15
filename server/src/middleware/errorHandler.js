import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: `Uploaded file exceeds the ${env.UPLOAD_MAX_MB}MB limit.`,
    });
  }

  const statusCode = err.statusCode || 500;
  const isServerErr = statusCode >= 500;

  if (isServerErr && env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    error: isServerErr && env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Request failed.',
    ...(err.details ? { details: err.details } : {}),
  });
}
