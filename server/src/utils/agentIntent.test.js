import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAgentIntent } from './agentIntent.js';
import { extractRequestedPlanDays } from './duration.js';

test('accepts clear English productivity planning requests', () => {
  for (const text of [
    'Help me learn JavaScript in 10 days.',
    'Create a five-day project plan.',
    'I want to prepare for a coding interview.',
    'Help me become more productive.',
  ]) {
    assert.equal(classifyAgentIntent(text).intent, 'productivity-plan');
  }
});

test('classifies a preserved goal with a replacement duration as a plan request', () => {
  const goal =
    'Create a Python AI internship preparation roadmap covering Python fundamentals, machine learning, APIs, and project work. Create an exactly 6-day plan for this goal.';

  assert.equal(classifyAgentIntent(goal).intent, 'productivity-plan');
  assert.equal(extractRequestedPlanDays(goal), 6);
});

test('recognizes common finish and delivery goals as productivity plans', () => {
  for (const text of [
    'I want to finish my project this week.',
    'I need to pass my JavaScript interview.',
    'I have to write a portfolio by Friday.',
    'Help me organize my study schedule.',
  ]) {
    assert.equal(classifyAgentIntent(text).intent, 'productivity-plan', text);
  }
});

test('accepts native and romanized Kannada planning requests', () => {
  assert.deepEqual(classifyAgentIntent('ನಾನು ಜಾವಾಸ್ಕ್ರಿಪ್ಟ್ ಕಲಿಯಬೇಕು.').intent, 'productivity-plan');
  const romanized = classifyAgentIntent('Nanu JavaScript interview ge tayaragabeku.');
  assert.equal(romanized.intent, 'productivity-plan');
  assert.equal(romanized.languageCode, 'kn-IN');
});

test('rejects resource lookup and general information as plan requests', () => {
  assert.equal(classifyAgentIntent('Give me a link to watch a YouTube tutorial.').intent, 'external-resource');
  assert.equal(classifyAgentIntent('Find an article about JavaScript.').intent, 'external-resource');
  assert.equal(classifyAgentIntent('Show me documentation for React.').intent, 'external-resource');
  assert.equal(classifyAgentIntent('What is a JavaScript closure?').intent, 'general');
});

test('keeps mixed planning and resource requests in the planning flow', () => {
  assert.equal(
    classifyAgentIntent('Create a five-day plan that includes watching a YouTube course.').intent,
    'productivity-plan',
  );
});
