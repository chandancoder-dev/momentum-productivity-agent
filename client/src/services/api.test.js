import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, getGoals, getPlans, getTasks, getVoiceAgentConfig } from './api.js';

const originalFetch = globalThis.fetch;
let requests = [];

before(() => {
  globalThis.fetch = async (url, options = {}) => {
    requests.push({ url: String(url), options });
    return globalThis.__apiResponse();
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.__apiResponse;
});

test('workspace reads use the expected API paths and unwrap collection responses', async () => {
  requests = [];
  globalThis.__apiResponse = () => new Response(JSON.stringify({ goals: [], tasks: [], plans: [] }));

  await getGoals();
  await getTasks();
  await getPlans();

  assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
    '/api/goals',
    '/api/tasks',
    '/api/plans',
  ]);
  assert.deepEqual(requests.map(({ options }) => Boolean(options.signal)), [true, true, true]);
});

test('Vite proxy connection failures produce an actionable backend message', async () => {
  globalThis.__apiResponse = () => new Response('http proxy error: ECONNREFUSED', {
    status: 500,
    statusText: 'Internal Server Error',
    headers: { 'Content-Type': 'text/plain' },
  });

  await assert.rejects(apiRequest('/api/health'), (error) => {
    assert.match(error.message, /Express is running on port 5000/);
    assert.equal(error.code, 'BACKEND_UNAVAILABLE');
    return true;
  });
});

test('loads only the server-approved Voice Agents identifiers', async () => {
  requests = [];
  globalThis.__apiResponse = () => new Response(JSON.stringify({
    config: { org_id: 'org', workspace_id: 'workspace', app_id: 'app' },
  }));

  const config = await getVoiceAgentConfig();

  assert.deepEqual(config, { org_id: 'org', workspace_id: 'workspace', app_id: 'app' });
  assert.equal(new URL(requests[0].url).pathname, '/api/agent/voice/config');
});
