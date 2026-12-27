import mongoose from 'mongoose';
import { Goal } from '../models/Goal.js';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/appError.js';

const FIELDS = new Set([
  'title', 'description', 'day', 'priority', 'status', 'estimatedMinutes',
  'dueDate', 'associatedGoal', 'associatedPlan',
]);
const PRIORITIES = Task.schema.path('priority').enumValues;
const STATUSES = Task.schema.path('status').enumValues;

function invalid(message) {
  throw new AppError(message, { statusCode: 400, code: 'INVALID_INPUT' });
}

function validateId(id, label = 'Task') {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError(`${label} ID must be a valid MongoDB ObjectId.`, {
      statusCode: 400,
      code: 'INVALID_ID',
    });
  }
}

function validateBody(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('Request body must be a JSON object.');
  for (const field of Object.keys(body)) {
    if (!FIELDS.has(field)) invalid(`Field "${field}" is not supported.`);
  }
  if (partial && Object.keys(body).length === 0) invalid('Provide at least one field to update.');
  for (const field of ['title', 'description']) {
    if ((!partial || body[field] !== undefined) && (typeof body[field] !== 'string' || !body[field].trim())) {
      invalid(`Task ${field} is required and must be a non-empty string.`);
    }
  }
  if ((!partial || body.estimatedMinutes !== undefined) &&
      (typeof body.estimatedMinutes !== 'number' || !Number.isFinite(body.estimatedMinutes) || body.estimatedMinutes <= 0)) {
    invalid('Task estimatedMinutes must be a positive number.');
  }
  if (body.day !== undefined && (!Number.isInteger(body.day) || body.day < 1)) {
    invalid('Task day must be a positive whole number.');
  }
  if (body.priority !== undefined && !PRIORITIES.includes(body.priority)) {
    invalid(`Task priority must be one of: ${PRIORITIES.join(', ')}.`);
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    invalid(`Task status must be one of: ${STATUSES.join(', ')}.`);
  }
  if (body.dueDate !== undefined && body.dueDate !== null) {
    if (typeof body.dueDate !== 'string' || !body.dueDate.trim()) {
      invalid('Task dueDate must be a valid date string or null.');
    }
    const date = new Date(body.dueDate);
    if (Number.isNaN(date.getTime())) invalid('Task dueDate must be a valid date string or null.');
  }
  for (const field of ['associatedGoal', 'associatedPlan']) {
    if (body[field] !== undefined && body[field] !== null && !mongoose.isObjectIdOrHexString(body[field])) {
      invalid(`${field} must be a valid MongoDB ObjectId or null.`);
    }
  }
  return body;
}

function supportsTransactions() {
  const type = mongoose.connection.getClient().topology?.description?.type;
  return type === 'ReplicaSetWithPrimary' || type === 'Sharded' || type === 'LoadBalanced';
}

async function validateReferences(values, session) {
  if (values.associatedGoal) {
    let query = Goal.exists({ _id: values.associatedGoal });
    if (session) query = query.session(session);
    if (!(await query)) {
      throw new AppError('Associated goal not found.', { statusCode: 404, code: 'GOAL_NOT_FOUND' });
    }
  }
  if (values.associatedPlan) {
    let query = Plan.exists({ _id: values.associatedPlan });
    if (session) query = query.session(session);
    if (!(await query)) {
      throw new AppError('Associated plan not found.', { statusCode: 404, code: 'PLAN_NOT_FOUND' });
    }
  }
}

async function guardGoalReference(goalId, session) {
  if (!goalId) return;
  const result = await Goal.updateOne({ _id: goalId }, { $inc: { __v: 1 } }, { session });
  if (result.matchedCount !== 1) {
    throw new AppError('Associated goal not found.', { statusCode: 404, code: 'GOAL_NOT_FOUND' });
  }
}

function handleModelError(error) {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    throw new AppError('Task data is invalid.', { statusCode: 400, code: 'INVALID_INPUT' });
  }
  throw error;
}

export async function listTasks(filters) {
  const query = {};
  if (filters.associatedGoal !== undefined) {
    if (filters.associatedGoal !== 'null') validateId(filters.associatedGoal, 'Goal');
    query.associatedGoal = filters.associatedGoal === 'null' ? null : filters.associatedGoal;
  }
  if (filters.status !== undefined) {
    if (!STATUSES.includes(filters.status)) invalid(`Task status must be one of: ${STATUSES.join(', ')}.`);
    query.status = filters.status;
  }
  return Task.find(query).sort({ createdAt: -1 });
}

export async function createTask(body) {
  const values = validateBody(body);
  try {
    if (values.associatedGoal && supportsTransactions()) {
      const session = await mongoose.startSession();
      try {
        let task;
        await session.withTransaction(async () => {
          await validateReferences(values, session);
          await guardGoalReference(values.associatedGoal, session);
          task = new Task(values);
          await task.save({ session });
        });
        return task;
      } finally {
        await session.endSession();
      }
    }
    await validateReferences(values);
    return await Task.create(values);
  } catch (error) {
    return handleModelError(error);
  }
}

export async function getTask(id) {
  validateId(id);
  const task = await Task.findById(id);
  if (!task) throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
  return task;
}

export async function updateTask(id, body) {
  validateId(id);
  const values = validateBody(body, { partial: true });
  try {
    if (values.associatedGoal && supportsTransactions()) {
      const session = await mongoose.startSession();
      try {
        let task;
        await session.withTransaction(async () => {
          await validateReferences(values, session);
          await guardGoalReference(values.associatedGoal, session);
          task = await Task.findByIdAndUpdate(id, values, {
            returnDocument: 'after',
            runValidators: true,
            session,
          });
          if (!task) throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
        });
        return task;
      } finally {
        await session.endSession();
      }
    }
    await validateReferences(values);
    const task = await Task.findByIdAndUpdate(id, values, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!task) throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
    return task;
  } catch (error) {
    return handleModelError(error);
  }
}

export async function completeTask(id) {
  validateId(id);
  const task = await Task.findByIdAndUpdate(
    id,
    { status: 'completed' },
    { returnDocument: 'after', runValidators: true },
  );
  if (!task) throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
  return task;
}

export async function deleteTask(id) {
  validateId(id);
  const topologyType = mongoose.connection.getClient().topology?.description?.type;
  const supportsTransactions =
    topologyType === 'ReplicaSetWithPrimary' ||
    topologyType === 'Sharded' ||
    topologyType === 'LoadBalanced';

  if (supportsTransactions) {
    const session = await mongoose.startSession();
    try {
      let deletedTask;
      await session.withTransaction(async () => {
        deletedTask = await Task.findById(id).session(session);
        if (!deletedTask) {
          throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
        }
        if (deletedTask.associatedPlan) {
          await Plan.updateOne(
            { _id: deletedTask.associatedPlan },
            { $pull: { tasks: deletedTask._id } },
            { session },
          );
        }
        await Task.deleteOne({ _id: deletedTask._id }, { session });
      });
      return deletedTask;
    } finally {
      await session.endSession();
    }
  }

  const task = await Task.findByIdAndDelete(id);
  if (!task) throw new AppError('Task not found.', { statusCode: 404, code: 'TASK_NOT_FOUND' });
  if (task.associatedPlan) {
    await Plan.updateOne({ _id: task.associatedPlan }, { $pull: { tasks: task._id } });
  }
  return task;
}
