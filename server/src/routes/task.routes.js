import { Router } from 'express';
import {
  completeTask,
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from '../controllers/task.controller.js';

const router = Router();

router.route('/').get(listTasks).post(createTask);
router.patch('/:id/complete', completeTask);
router.route('/:id').get(getTask).patch(updateTask).delete(deleteTask);

export default router;
