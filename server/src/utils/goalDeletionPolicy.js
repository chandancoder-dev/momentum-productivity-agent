import { AppError } from './appError.js';

export function assertGoalUnreferenced({ hasPlan, hasTask }) {
  if (hasPlan || hasTask) {
    throw new AppError(
      'This goal is still used by a saved plan or task. Reassign or remove those references before deleting the goal.',
      { statusCode: 409, code: 'GOAL_IN_USE' },
    );
  }
}
