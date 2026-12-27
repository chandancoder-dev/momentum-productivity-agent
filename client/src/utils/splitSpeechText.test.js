import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_SPEECH_CHARS, splitSpeechText } from './splitSpeechText.js';

test('keeps short speech as one unchanged chunk', () => {
  const text = 'Hello. ನಿಮ್ಮ ಯೋಜನೆ ಸಿದ್ಧವಾಗಿದೆ.';
  assert.deepEqual(splitSpeechText(text), [text]);
});

test('splits long text at sentence boundaries and preserves all content', () => {
  const sentence = 'This is one complete sentence. ';
  const text = sentence.repeat(180);
  const chunks = splitSpeechText(text);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => [...chunk].length <= MAX_SPEECH_CHARS));
  assert.equal(chunks.join(' '), text.trim());
  assert.ok(chunks.slice(0, -1).every((chunk) => chunk.endsWith('.')));
});

test('splits oversized unbroken text by Unicode code points without loss', () => {
  const text = 'ಕ'.repeat(2601);
  const chunks = splitSpeechText(text);
  assert.equal(chunks.length, 2);
  assert.ok(chunks.every((chunk) => [...chunk].length <= MAX_SPEECH_CHARS));
  assert.equal(chunks.join(''), text);
});
