import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPlanLengthFollowUpGoal } from './planLengthFollowUp.js';

test('a duration-only reply replaces the rejected length and retains the original topics', () => {
  const originalGoal =
    'Create a 60-day Python AI internship preparation roadmap covering Python fundamentals, machine learning, APIs, and project work.';

  const goal = buildPlanLengthFollowUpGoal(originalGoal, 'Okay, prepare for 6 days.');

  assert.equal(
    goal,
    'Create a Python AI internship preparation roadmap covering Python fundamentals, machine learning, APIs, and project work. Create an exactly 6-day plan for this goal.',
  );
  assert.doesNotMatch(goal, /\b60\s*-?\s*days?\b/i);
});

test('accepts written day counts in concise duration replies', () => {
  const goal = buildPlanLengthFollowUpGoal(
    'Prepare for a 60-day Python AI internship roadmap.',
    'Okay, six days.',
  );

  assert.match(goal, /exactly 6-day plan/);
});

test('does not treat a new goal or an ambiguous duration as a duration-only reply', () => {
  const originalGoal = 'Prepare a 60-day Python AI internship roadmap.';

  assert.equal(
    buildPlanLengthFollowUpGoal(originalGoal, 'Help me learn data science in 6 days.'),
    null,
  );
  assert.equal(buildPlanLengthFollowUpGoal(originalGoal, '6 or 8 days'), null);
});
