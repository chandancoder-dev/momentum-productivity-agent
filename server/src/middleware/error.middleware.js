import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
}

// Express identifies error-handling middleware by its 4-parameter signature.
export function errorHandler(err, req, res, _next) {
  if (env.nodeEnv === 'development') {
    console.error('[api] request failed', {
      name: typeof err?.name === 'string' ? err.name : 'Error',
      code: typeof err?.code === 'string' ? err.code : 'INTERNAL_ERROR',
      statusCode: Number.isInteger(err?.statusCode) ? err.statusCode : 500,
      ...(err?.audioDiagnostics ? { audioDiagnostics: err.audioDiagnostics } : {}),
    });
  }
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: {
        code: err?.field === 'file' ? 'DOCUMENT_TOO_LARGE' : 'AUDIO_TOO_LARGE',
        message: err?.field === 'file'
          ? 'Documents must be 100 MiB or smaller.'
          : 'Audio recording is too large. Please try a shorter recording.',
      },
    });
  }
  if (err?.code?.startsWith?.('LIMIT_')) {
    if (req.originalUrl?.startsWith('/api/documents/')) {
      return res.status(400).json({
        error: {
          code: 'INVALID_DOCUMENT_UPLOAD',
          message: 'Upload one supported document using the file field.',
        },
      });
    }
    return res.status(400).json({
      error: {
        code: 'INVALID_AUDIO_UPLOAD',
        message: 'Upload one audio recording using the audio field.',
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
  }

  const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
  const code = typeof err?.code === 'string' ? err.code : 'INTERNAL_ERROR';
  if (Number.isInteger(err?.retryAfterSeconds) && err.retryAfterSeconds > 0) {
    res.set('Retry-After', String(err.retryAfterSeconds));
  }
  const message =
    statusCode < 500 || err?.name === 'AppError'
      ? err.message
      : 'An unexpected server error occurred.';

  return res.status(statusCode).json({
    error: {
      code,
      message,
      ...(Number.isInteger(err?.retryAfterSeconds) && err.retryAfterSeconds > 0
        ? { retryAfterSeconds: err.retryAfterSeconds }
        : {}),
    },
  });
}
