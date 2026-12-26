import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  getGoal,
  listGoals,
  updateGoal,
} from '../controllers/goal.controller.js';

const router = Router();

router.route('/').get(listGoals).post(createGoal);
router.route('/:id').get(getGoal).patch(updateGoal).delete(deleteGoal);

export default router;
