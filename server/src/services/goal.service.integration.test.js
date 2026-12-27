import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Goal } from '../models/Goal.js';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { deleteGoal } from './goal.service.js';

test('goal deletion preserves referenced plans and tasks and removes an unused goal', {
  skip:
    process.env.RUN_MONGODB_INTEGRATION_TESTS !== '1'
      ? 'Set RUN_MONGODB_INTEGRATION_TESTS=1 to run the live database test.'
      : !env.mongodbUri && 'Set MONGODB_URI in server/.env to run the database integration test.',
}, async (t) => {
  const ids = { goals: [], plans: [], tasks: [] };
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 8000 });
  try {
    const topology = mongoose.connection.getClient().topology?.description?.type;
    if (!['ReplicaSetWithPrimary', 'Sharded', 'LoadBalanced'].includes(topology)) {
      t.skip('Goal deletion requires a transaction-capable MongoDB topology.');
      return;
    }

    const planGoal = await Goal.create({ title: `Deletion check ${new mongoose.Types.ObjectId()}` });
    ids.goals.push(planGoal._id);
    const plan = await Plan.create({
      goalSummary: 'Temporary integration record',
      planTitle: 'Temporary integration plan',
      languageCode: 'en-IN',
      tasks: [],
      nextAction: 'Temporary test action',
      encouragement: 'Temporary test message',
      associatedGoal: planGoal._id,
    });
    ids.plans.push(plan._id);
    const planTask = await Task.create({
      title: 'Temporary plan task',
      description: 'Temporary integration task',
      estimatedMinutes: 10,
      associatedGoal: planGoal._id,
      associatedPlan: plan._id,
    });
    ids.tasks.push(planTask._id);
    plan.tasks = [planTask._id];
    await plan.save();

    await assert.rejects(deleteGoal(planGoal._id), (error) => error.code === 'GOAL_IN_USE');
    assert.ok(await Plan.findById(plan._id));
    assert.ok(await Task.findById(planTask._id));

    const taskGoal = await Goal.create({ title: `Task deletion check ${new mongoose.Types.ObjectId()}` });
    ids.goals.push(taskGoal._id);
    const independentTask = await Task.create({
      title: 'Temporary task reference',
      description: 'Temporary integration task',
      estimatedMinutes: 10,
      associatedGoal: taskGoal._id,
    });
    ids.tasks.push(independentTask._id);
    await assert.rejects(deleteGoal(taskGoal._id), (error) => error.code === 'GOAL_IN_USE');
    assert.ok(await Task.findById(independentTask._id));

    const unusedGoal = await Goal.create({ title: `Unused goal check ${new mongoose.Types.ObjectId()}` });
    ids.goals.push(unusedGoal._id);
    await deleteGoal(unusedGoal._id);
    assert.equal(await Goal.exists({ _id: unusedGoal._id }), null);
  } finally {
    if (ids.tasks.length) await Task.deleteMany({ _id: { $in: ids.tasks } });
    if (ids.plans.length) await Plan.deleteMany({ _id: { $in: ids.plans } });
    if (ids.goals.length) await Goal.deleteMany({ _id: { $in: ids.goals } });
    await mongoose.disconnect();
  }
});
