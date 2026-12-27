import test from 'node:test';
import assert from 'node:assert/strict';
import { hoursToMinutes } from './planPreferences.js';
import { DOCUMENT_LANGUAGES, PLAN_OUTPUT_LANGUAGES } from './supportedLanguages.js';

test('converts supported half-hour study times into the planner minute contract', () => {
  assert.equal(hoursToMinutes(1), 60);
  assert.equal(hoursToMinutes(1.5), 90);
  assert.equal(hoursToMinutes(2), 120);
  assert.equal(hoursToMinutes(2.5), 150);
  assert.equal(hoursToMinutes(24), 1440);
});

test('rejects invalid study-time values', () => {
  for (const value of [0, -0.5, 24.5, 25, Number.NaN, '']) {
    assert.equal(hoursToMinutes(value), null, `expected ${String(value)} to be invalid`);
  }
  assert.equal(hoursToMinutes(0.25), null);
});

test('exposes the 23 Document AI languages and the supported 11 plan languages', () => {
  assert.equal(DOCUMENT_LANGUAGES.length, 23);
  assert.equal(PLAN_OUTPUT_LANGUAGES.length, 11);
  assert.deepEqual(PLAN_OUTPUT_LANGUAGES.map(([code]) => code), [
    'en-IN', 'hi-IN', 'bn-IN', 'gu-IN', 'mr-IN', 'ta-IN', 'te-IN', 'kn-IN', 'ml-IN', 'pa-IN', 'od-IN',
  ]);
  assert.equal(DOCUMENT_LANGUAGES.find(([code]) => code === 'ur-IN')?.[1], 'Urdu');
});
