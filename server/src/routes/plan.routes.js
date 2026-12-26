import { Router } from 'express';
import { deletePlan, getPlan, listPlans } from '../controllers/plan.controller.js';

const router = Router();

router.get('/', listPlans);
router.route('/:id').get(getPlan).delete(deletePlan);

export default router;
