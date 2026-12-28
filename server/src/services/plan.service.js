import mongoose from 'mongoose';
import { Goal } from '../models/Goal.js';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { connectDatabase } from '../db/connection.js';
import { AppError } from '../utils/appError.js';
import { detectLanguageCode, isSupportedLanguageCode } from '../utils/language.js';

const PRIORITIES = Task.schema.path('priority').enumValues;

function invalidGeneratedPlan() {
  throw new AppError('Sarvam AI returned an incomplete or invalid plan; nothing was saved.', {
    statusCode: 502,
    code: 'INVALID_MODEL_RESPONSE',
  });
}

function validateGeneratedResult(result) {
  const plan = result?.plan;
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) invalidGeneratedPlan();
  for (const field of ['goalSummary', 'planTitle', 'nextAction', 'encouragement']) {
    if (typeof plan[field] !== 'string' || !plan[field].trim()) invalidGeneratedPlan();
  }
  if (!isSupportedLanguageCode(plan.languageCode)) invalidGeneratedPlan();
  if (!Array.isArray(plan.tasks) || plan.tasks.length === 0) invalidGeneratedPlan();
  if (plan.deadline !== null && plan.deadline !== undefined) {
    if (typeof plan.deadline !== 'string' || Number.isNaN(new Date(plan.deadline).getTime())) {
      invalidGeneratedPlan();
    }
  }
  for (const task of plan.tasks) {
    if (
      !task ||
      typeof task.title !== 'string' || !task.title.trim() ||
      typeof task.description !== 'string' || !task.description.trim() ||
      !Number.isInteger(task.day) || task.day < 1 ||
      typeof task.estimatedMinutes !== 'number' || !Number.isFinite(task.estimatedMinutes) || task.estimatedMinutes <= 0 ||
      !PRIORITIES.includes(task.priority)
    ) invalidGeneratedPlan();
  }
  if (result.requestedDays) {
    const taskDays = plan.tasks.map((task) => task.day).sort((a, b) => a - b);
    if (
      plan.tasks.length !== result.requestedDays ||
      taskDays.some((day, index) => day !== index + 1)
    ) invalidGeneratedPlan();
  }
  if (result.dailyAvailableMinutes) {
    const totals = new Map();
    for (const task of plan.tasks) {
      totals.set(task.day, (totals.get(task.day) || 0) + task.estimatedMinutes);
    }
    if ([...totals.values()].some((minutes) => minutes > result.dailyAvailableMinutes)) {
      invalidGeneratedPlan();
    }
  }
  if (result.generatedAt && Number.isNaN(new Date(result.generatedAt).getTime())) invalidGeneratedPlan();
  return plan;
}

function validateIdempotencyKey(key) {
  if (key === undefined) return undefined;
  if (typeof key !== 'string' || !/^[\x21-\x7E]{1,128}$/.test(key)) {
    throw new AppError('Idempotency-Key must contain 1 to 128 visible ASCII characters.', {
      statusCode: 400,
      code: 'INVALID_IDEMPOTENCY_KEY',
    });
  }
  return key;
}

function populatePlan(query) {
  return query.populate('associatedGoal').populate('tasks');
}

function toPlanResponse(document) {
  const plan = document.toObject({ depopulate: false });
  return {
    _id: plan._id,
    goalSummary: plan.goalSummary,
    planTitle: plan.planTitle,
    languageCode: plan.languageCode || detectLanguageCode([
      plan.planTitle,
      plan.goalSummary,
      ...(Array.isArray(plan.tasks) ? plan.tasks.flatMap((task) => [task?.title, task?.description]) : []),
      plan.nextAction,
      plan.encouragement,
    ].join(' ')) || 'en-IN',
    deadline: plan.deadline ? new Date(plan.deadline).toISOString().slice(0, 10) : null,
    tasks: plan.tasks.map((task) => (typeof task?.toObject === 'function' ? task.toObject() : task)),
    nextAction: plan.nextAction,
    encouragement: plan.encouragement,
    associatedGoal: typeof plan.associatedGoal?.toObject === 'function'
      ? plan.associatedGoal.toObject()
      : plan.associatedGoal,
    generatedAt: plan.generatedAt,
  };
}

async function findByIdempotencyKey(key) {
  if (!key) return null;
  const existing = await populatePlan(Plan.findOne({ idempotencyKey: key }));
  return existing ? toPlanResponse(existing) : null;
}

function supportsTransactions() {
  const type = mongoose.connection.getClient().topology?.description?.type;
  return type === 'ReplicaSetWithPrimary' || type === 'Sharded' || type === 'LoadBalanced';
}

async function createPlanDocuments(planData, result, idempotencyKey, session, onCreated) {
  const options = session ? { session } : {};
  const goal = new Goal({
    title: planData.planTitle,
    description: planData.goalSummary,
    deadline: planData.deadline ?? null,
  });
  await goal.save(options);
  onCreated?.({ goalId: goal._id });

  const plan = new Plan({
    goalSummary: planData.goalSummary,
    planTitle: planData.planTitle,
    languageCode: planData.languageCode,
    deadline: planData.deadline ?? null,
    tasks: [],
    nextAction: planData.nextAction,
    encouragement: planData.encouragement,
    associatedGoal: goal._id,
    generatedAt: result.generatedAt ? new Date(result.generatedAt) : new Date(),
    ...(idempotencyKey ? { idempotencyKey } : {}),
  });
  await plan.save(options);
  onCreated?.({ goalId: goal._id, planId: plan._id });

  const taskData = planData.tasks.map((task) => ({
    title: task.title,
    description: task.description,
    day: task.day,
    priority: task.priority,
    estimatedMinutes: task.estimatedMinutes,
    status: 'pending',
    dueDate: null,
    associatedGoal: goal._id,
    associatedPlan: plan._id,
  }));
  const tasks = await Task.insertMany(taskData, { ...options, ordered: true });
  plan.tasks = tasks.map((task) => task._id);
  await plan.save(options);
  return { goal, plan };
}

async function persistWithTransaction(planData, result, idempotencyKey) {
  const session = await mongoose.startSession();
  try {
    let saved;
    await session.withTransaction(async () => {
      saved = await createPlanDocuments(planData, result, idempotencyKey, session);
    });
    return saved;
  } finally {
    await session.endSession();
  }
}

async function persistWithCompensation(planData, result, idempotencyKey) {
  let goalId;
  let planId;
  try {
    return await createPlanDocuments(planData, result, idempotencyKey, undefined, (created) => {
      goalId = created.goalId;
      planId = created.planId;
    });
  } catch (error) {
    if (planId) await Task.deleteMany({ associatedPlan: planId }).catch(() => {});
    if (planId) await Plan.findByIdAndDelete(planId).catch(() => {});
    if (goalId) await Goal.findByIdAndDelete(goalId).catch(() => {});
    throw error;
  }
}

export async function persistGeneratedPlan(result, { idempotencyKey: rawKey } = {}) {
  try {
    await connectDatabase();
  } catch {
    throw new AppError('The database is temporarily unavailable. Your plan was not saved; please try again shortly.', {
      statusCode: 503,
      code: 'DATABASE_UNAVAILABLE',
    });
  }
  const planData = validateGeneratedResult(result);
  const idempotencyKey = validateIdempotencyKey(rawKey);
  const existing = await findByIdempotencyKey(idempotencyKey);
  if (existing) {
    return {
      plan: existing,
      goalId: existing.associatedGoal?._id || existing.associatedGoal,
      planId: existing._id,
      generatedAt: existing.generatedAt,
      model: result.model,
      reused: true,
    };
  }

  let saved;
  try {
    saved = supportsTransactions()
      ? await persistWithTransaction(planData, result, idempotencyKey)
      : await persistWithCompensation(planData, result, idempotencyKey);
  } catch (error) {
    if (error?.code === 11000 && idempotencyKey) {
      const duplicate = await findByIdempotencyKey(idempotencyKey);
      if (duplicate) {
        return {
          plan: duplicate,
          goalId: duplicate.associatedGoal?._id || duplicate.associatedGoal,
          planId: duplicate._id,
          generatedAt: duplicate.generatedAt,
          model: result.model,
          reused: true,
        };
      }
    }
    throw error;
  }

  const populated = await populatePlan(Plan.findById(saved.plan._id));
  if (!populated) {
    throw new AppError('The generated plan could not be loaded after saving.', {
      statusCode: 500,
      code: 'PLAN_SAVE_FAILED',
    });
  }
  return {
    plan: toPlanResponse(populated),
    goalId: saved.goal._id,
    planId: saved.plan._id,
    generatedAt: saved.plan.generatedAt,
    model: result.model,
    reused: false,
  };
}

export async function listPlans() {
  const plans = await populatePlan(Plan.find().sort({ generatedAt: -1 }));
  return plans.map(toPlanResponse);
}

export async function getPlan(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError('Plan ID must be a valid MongoDB ObjectId.', {
      statusCode: 400,
      code: 'INVALID_ID',
    });
  }
  const plan = await populatePlan(Plan.findById(id));
  if (!plan) throw new AppError('Plan not found.', { statusCode: 404, code: 'PLAN_NOT_FOUND' });
  return toPlanResponse(plan);
}

async function deletePlanDocuments(id, session) {
  let planQuery = Plan.findById(id);
  if (session) planQuery = planQuery.session(session);
  const plan = await planQuery;
  if (!plan) {
    throw new AppError('Plan not found.', { statusCode: 404, code: 'PLAN_NOT_FOUND' });
  }

  const referencedTaskIds = new Set(plan.tasks.map((taskId) => String(taskId)));
  const relatedTasksQuery = Task.find({
    $or: [{ associatedPlan: plan._id }, { _id: { $in: [...referencedTaskIds] } }],
  }).select('_id associatedPlan associatedGoal');
  if (session) relatedTasksQuery.session(session);
  const relatedTasks = await relatedTasksQuery;
  const planId = String(plan._id);
  const goalId = plan.associatedGoal ? String(plan.associatedGoal) : null;
  const taskIds = relatedTasks
    .filter((task) => {
      const taskPlanId = task.associatedPlan ? String(task.associatedPlan) : null;
      const taskGoalId = task.associatedGoal ? String(task.associatedGoal) : null;
      if (taskPlanId === planId) return true;
      return (
        referencedTaskIds.has(String(task._id)) &&
        !taskPlanId &&
        (!goalId || !taskGoalId || taskGoalId === goalId)
      );
    })
    .map((task) => task._id);

  const options = session ? { session } : {};
  const taskResult = taskIds.length
    ? await Task.deleteMany({ _id: { $in: taskIds } }, options)
    : { deletedCount: 0 };
  const planResult = await Plan.deleteOne({ _id: plan._id }, options);
  if (planResult.deletedCount !== 1) {
    throw new AppError('Plan not found.', { statusCode: 404, code: 'PLAN_NOT_FOUND' });
  }

  let deletedGoal = false;
  if (plan.associatedGoal) {
    let otherPlanQuery = Plan.exists({
      _id: { $ne: plan._id },
      associatedGoal: plan.associatedGoal,
    });
    if (session) otherPlanQuery = otherPlanQuery.session(session);
    if (!(await otherPlanQuery)) {
      const goalResult = await Goal.deleteOne({ _id: plan.associatedGoal }, options);
      deletedGoal = goalResult.deletedCount === 1;
    }
  }

  return {
    planId,
    deletedTasks: taskResult.deletedCount,
    deletedGoal,
  };
}

export async function deletePlan(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new AppError('Plan ID must be a valid MongoDB ObjectId.', {
      statusCode: 400,
      code: 'INVALID_ID',
    });
  }

  const topologyType = mongoose.connection.getClient().topology?.description?.type;
  const transactionsSupported =
    topologyType === 'ReplicaSetWithPrimary' ||
    topologyType === 'Sharded' ||
    topologyType === 'LoadBalanced';
  if (!transactionsSupported) return deletePlanDocuments(id);

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await deletePlanDocuments(id, session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
