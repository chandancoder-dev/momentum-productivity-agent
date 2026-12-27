import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLanguageCode, isSupportedLanguageCode, SUPPORTED_LANGUAGE_CODES } from './language.js';
import { Plan } from '../models/Plan.js';

test('accepts all 11 plan language codes and readable aliases', () => {
  assert.equal(SUPPORTED_LANGUAGE_CODES.length, 11);
  for (const code of SUPPORTED_LANGUAGE_CODES) {
    assert.equal(normalizeLanguageCode(code), code);
    assert.equal(isSupportedLanguageCode(code), true);
    assert.equal(Plan.schema.path('languageCode').enumValues.includes(code), true);
  }
  assert.equal(normalizeLanguageCode('kannada'), 'kn-IN');
  assert.equal(normalizeLanguageCode('Hindi'), 'hi-IN');
  assert.equal(normalizeLanguageCode('or-IN'), null);
});
