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
export function errorHandler(err, _req, res, _next) {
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
        code: 'AUDIO_TOO_LARGE',
        message: 'Audio recording is too large. Please try a shorter recording.',
      },
    });
  }
  if (err?.code?.startsWith?.('LIMIT_')) {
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
  const message =
    statusCode < 500 || err?.name === 'AppError'
      ? err.message
      : 'An unexpected server error occurred.';

  return res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
