import { Router } from 'express';
import { getDatabaseStatus } from '../db/connection.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'momentum-api',
    database: getDatabaseStatus(),
  });
});

export default router;
