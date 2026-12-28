import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  getGoal,
  listGoals,
  updateGoal,
} from '../controllers/goal.controller.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.route('/')
  .get(requireDatabase, listGoals)
  .post(requireDatabase, createGoal);
router.route('/:id')
  .get(requireDatabase, getGoal)
  .patch(requireDatabase, updateGoal)
  .delete(requireDatabase, deleteGoal);

export default router;
