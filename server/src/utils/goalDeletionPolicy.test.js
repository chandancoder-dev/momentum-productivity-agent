import test from 'node:test';
import assert from 'node:assert/strict';
import { assertGoalUnreferenced } from './goalDeletionPolicy.js';

test('allows deletion when no plan or task references the goal', () => {
  assert.doesNotThrow(() => assertGoalUnreferenced({ hasPlan: false, hasTask: false }));
});

test('rejects deletion when a plan references the goal', () => {
  assert.throws(
    () => assertGoalUnreferenced({ hasPlan: true, hasTask: false }),
    (error) => error.statusCode === 409 && error.code === 'GOAL_IN_USE',
  );
});

test('rejects deletion when a task references the goal', () => {
  assert.throws(
    () => assertGoalUnreferenced({ hasPlan: false, hasTask: true }),
    (error) => error.statusCode === 409 && error.code === 'GOAL_IN_USE',
  );
});
