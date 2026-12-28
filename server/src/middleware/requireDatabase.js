import { AppError } from '../utils/appError.js';
import { connectDatabase } from '../db/connection.js';

export async function requireDatabase(_req, _res, next) {
  try {
    await connectDatabase();
    return next();
  } catch {
    return next(new AppError(
      'The database is temporarily unavailable. Please try again shortly.',
      { statusCode: 503, code: 'DATABASE_UNAVAILABLE' },
    ));
  }
}
