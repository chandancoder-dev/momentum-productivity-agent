import { Router } from 'express';
import { connectDatabase, getDatabaseStatus } from '../db/connection.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  let database;
  try {
    await connectDatabase();
    database = getDatabaseStatus();
  } catch (error) {
    database = getDatabaseStatus();
    if (database === 'connected') return next(error);
  }

  return res.status(200).json({
    status: 'ok',
    service: 'momentum-api',
    database,
  });
});

export default router;
