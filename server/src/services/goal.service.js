import mongoose from 'mongoose';
import { Goal } from '../models/Goal.js';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/appError.js';
import { assertGoalUnreferenced } from '../utils/goalDeletionPolicy.js';

const FIELDS = new Set(['title', 'description', 'status', 'deadline']);
const STATUSES = Goal.schema.path('status').enumValues;

function invalid(message) {
  throw new AppError(message, { statusCode: 400, code: 'INVALID_INPUT' });
}

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError('Goal ID must be a valid MongoDB ObjectId.', {
      statusCode: 400,
      code: 'INVALID_ID',
    });
  }
}

function validateBody(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    invalid('Request body must be a JSON object.');
  }
  for (const field of Object.keys(body)) {
    if (!FIELDS.has(field)) invalid(`Field "${field}" is not supported.`);
  }
  if (!partial && (typeof body.title !== 'string' || !body.title.trim())) {
    invalid('Goal title is required.');
  }
  if (partial && Object.keys(body).length === 0) invalid('Provide at least one field to update.');
  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim())) {
    invalid('Goal title must be a non-empty string.');
  }
  if (body.description !== undefined && typeof body.description !== 'string') {
    invalid('Goal description must be a string.');
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    invalid(`Goal status must be one of: ${STATUSES.join(', ')}.`);
  }
  if (body.deadline !== undefined && body.deadline !== null) {
    if (typeof body.deadline !== 'string' || !body.deadline.trim()) {
      invalid('Goal deadline must be a valid date string or null.');
    }
    const date = new Date(body.deadline);
    if (Number.isNaN(date.getTime())) invalid('Goal deadline must be a valid date string or null.');
  }
  return body;
}

function handleModelError(error) {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    throw new AppError('Goal data is invalid.', { statusCode: 400, code: 'INVALID_INPUT' });
  }
  throw error;
}

export async function listGoals() {
  return Goal.find().sort({ updatedAt: -1 });
}

export async function createGoal(body) {
  const values = validateBody(body);
  try {
    return await Goal.create(values);
  } catch (error) {
    return handleModelError(error);
  }
}

export async function getGoal(id) {
  validateId(id);
  const goal = await Goal.findById(id);
  if (!goal) throw new AppError('Goal not found.', { statusCode: 404, code: 'GOAL_NOT_FOUND' });
  return goal;
}

export async function updateGoal(id, body) {
  validateId(id);
  const values = validateBody(body, { partial: true });
  try {
    const goal = await Goal.findByIdAndUpdate(id, values, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!goal) throw new AppError('Goal not found.', { statusCode: 404, code: 'GOAL_NOT_FOUND' });
    return goal;
  } catch (error) {
    return handleModelError(error);
  }
}

export async function deleteGoal(id) {
  validateId(id);
  if (mongoose.connection.readyState !== 1) {
    throw new AppError('The database is unavailable. The goal was not deleted.', {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
    });
  }

  const topology = mongoose.connection.getClient().topology?.description?.type;
  if (!['ReplicaSetWithPrimary', 'Sharded', 'LoadBalanced'].includes(topology)) {
    throw new AppError('Goal deletion requires MongoDB transaction support to protect saved plans and tasks.', {
      statusCode: 503,
      code: 'GOAL_DELETE_REQUIRES_TRANSACTIONS',
    });
  }

  const session = await mongoose.startSession();
  try {
    let deletedGoal;
    await session.withTransaction(async () => {
      const goal = await Goal.findById(id).session(session);
      if (!goal) {
        throw new AppError('Goal not found.', { statusCode: 404, code: 'GOAL_NOT_FOUND' });
      }
      const [hasPlan, hasTask] = await Promise.all([
        Plan.exists({ associatedGoal: goal._id }).session(session),
        Task.exists({ associatedGoal: goal._id }).session(session),
      ]);
      assertGoalUnreferenced({ hasPlan: Boolean(hasPlan), hasTask: Boolean(hasTask) });
      deletedGoal = await Goal.findOneAndDelete({ _id: goal._id }).session(session);
      if (!deletedGoal) {
        throw new AppError('The goal changed while deletion was in progress. Please retry.', {
          statusCode: 409,
          code: 'GOAL_CHANGED',
        });
      }
    });
    return deletedGoal;
  } finally {
    await session.endSession();
  }
}
