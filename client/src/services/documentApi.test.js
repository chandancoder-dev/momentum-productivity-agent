import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { getDocumentParseStatus, generateAgentPlan, submitDocumentParse } from './api.js';

const originalFetch = globalThis.fetch;
let requests = [];

before(() => {
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), options });
    return globalThis.__documentApiResponse();
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.__documentApiResponse;
});

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

test('uploads a document as multipart with settings and a stable idempotency key', async () => {
  requests = [];
  globalThis.__documentApiResponse = () => jsonResponse({ jobId: 'job_abcdefgh', status: 'pending' }, 202);
  const file = new Blob(['test PDF bytes'], { type: 'application/pdf' });
  file.name = 'notes.pdf';
  const result = await submitDocumentParse(
    { file, language: 'kn-IN', contentType: 'handwritten' },
    { idempotencyKey: 'stable-retry-key' },
  );
  assert.equal(result.jobId, 'job_abcdefgh');
  assert.equal(requests[0].url.endsWith('/api/documents/parse'), true);
  assert.equal(requests[0].options.headers['Idempotency-Key'], 'stable-retry-key');
  assert.equal(requests[0].options.body.get('file').name, 'notes.pdf');
  assert.equal(requests[0].options.body.get('language'), 'kn-IN');
  assert.equal(requests[0].options.body.get('contentType'), 'handwritten');
});

test('returns status and retry guidance, and forwards reviewed material to the existing plan API', async () => {
  requests = [];
  globalThis.__documentApiResponse = () => jsonResponse({ status: 'running', retryAfterSeconds: 4 });
  assert.equal((await getDocumentParseStatus('job_abcdefgh')).retryAfterSeconds, 4);

  globalThis.__documentApiResponse = () => jsonResponse({
    error: { code: 'DOCUMENT_AI_RATE_LIMITED', message: 'Wait and retry.', retryAfterSeconds: 9 },
  }, 429, { 'Retry-After': '9' });
  await assert.rejects(getDocumentParseStatus('job_abcdefgh'), (error) => error.status === 429 && error.retryAfterSeconds === 9);

  globalThis.__documentApiResponse = () => jsonResponse({ plan: { tasks: [] }, meta: { model: 'sarvam-105b' } });
  await generateAgentPlan({
    goal: 'Study the uploaded notes.', languageCode: 'en-IN', dailyAvailableMinutes: 60,
    referenceMaterial: 'Reviewed OCR text from the document.',
  });
  const body = JSON.parse(requests.at(-1).options.body);
  assert.equal(body.referenceMaterial, 'Reviewed OCR text from the document.');
  assert.equal(body.languageCode, 'en-IN');
});
