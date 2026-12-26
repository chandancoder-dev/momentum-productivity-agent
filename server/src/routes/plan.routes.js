import { Router } from 'express';
import { getPlan, listPlans } from '../controllers/plan.controller.js';

const router = Router();

router.get('/', listPlans);
router.get('/:id', getPlan);

export default router;
