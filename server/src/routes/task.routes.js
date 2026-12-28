import { Router } from 'express';
import {
  completeTask,
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from '../controllers/task.controller.js';
import { requireDatabase } from '../middleware/requireDatabase.js';

const router = Router();

router.route('/')
  .get(requireDatabase, listTasks)
  .post(requireDatabase, createTask);
router.patch('/:id/complete', requireDatabase, completeTask);
router.route('/:id')
  .get(requireDatabase, getTask)
  .patch(requireDatabase, updateTask)
  .delete(requireDatabase, deleteTask);

export default router;
