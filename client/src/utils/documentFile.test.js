import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDocumentFileSize, MAX_DOCUMENT_BYTES, validateDocumentSelection } from './documentFile.js';

test('accepts supported files within the size limit and formats their size', () => {
  assert.deepEqual(validateDocumentSelection({ name: 'notes.PDF', size: 1024 }), { valid: true, message: '' });
  assert.deepEqual(validateDocumentSelection({ name: 'notes.docx', size: MAX_DOCUMENT_BYTES }), { valid: true, message: '' });
  assert.equal(formatDocumentFileSize(1024 * 1024), '1.0 MiB');
});

test('rejects empty, unsupported, and oversized files with specific feedback', () => {
  assert.match(validateDocumentSelection(null).message, /Choose a document/);
  assert.match(validateDocumentSelection({ name: 'notes.txt', size: 42 }).message, /PDF, PNG/);
  assert.match(validateDocumentSelection({ name: 'notes.pdf', size: 0 }).message, /empty/);
  assert.match(validateDocumentSelection({ name: 'notes.pdf', size: MAX_DOCUMENT_BYTES + 1 }).message, /100 MiB/);
});
