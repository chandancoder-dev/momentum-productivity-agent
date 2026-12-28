import { Router } from 'express';
import { deletePlan, getPlan, listPlans } from '../controllers/plan.controller.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.get('/', requireDatabase, listPlans);
router.route('/:id')
  .get(requireDatabase, getPlan)
  .delete(requireDatabase, deletePlan);

export default router;
