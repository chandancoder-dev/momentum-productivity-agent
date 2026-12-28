import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import {
  getVoiceAgentClientConfig,
  getVoiceAgentSignedUrl,
} from './voiceAgent.service.js';

const originalFetch = globalThis.fetch;
const originalConfiguration = {
  apiKey: env.sarvamVoiceAgentApiKey,
  sarvamApiKey: env.sarvamApiKey,
  orgId: env.sarvamVoiceAgentOrgId,
  workspaceId: env.sarvamVoiceAgentWorkspaceId,
  appId: env.sarvamVoiceAgentAppId,
};

before(() => {
  env.sarvamApiKey = 'test-general-sarvam-key';
  env.sarvamVoiceAgentApiKey = 'test-dedicated-voice-key';
  env.sarvamVoiceAgentOrgId = 'test-org';
  env.sarvamVoiceAgentWorkspaceId = 'test-workspace';
  env.sarvamVoiceAgentAppId = 'test-app';
});

after(() => {
  globalThis.fetch = originalFetch;
  env.sarvamApiKey = originalConfiguration.sarvamApiKey;
  env.sarvamVoiceAgentApiKey = originalConfiguration.apiKey;
  env.sarvamVoiceAgentOrgId = originalConfiguration.orgId;
  env.sarvamVoiceAgentWorkspaceId = originalConfiguration.workspaceId;
  env.sarvamVoiceAgentAppId = originalConfiguration.appId;
});

test('exposes only the identifiers needed by the browser SDK', () => {
  assert.deepEqual(getVoiceAgentClientConfig(), {
    org_id: 'test-org',
    workspace_id: 'test-workspace',
    app_id: 'test-app',
  });
  assert.equal(Object.hasOwn(getVoiceAgentClientConfig(), 'apiKey'), false);
});

test('reports incomplete server configuration without attempting an upstream request', () => {
  env.sarvamVoiceAgentApiKey = '';
  assert.throws(
    getVoiceAgentClientConfig,
    (error) => error instanceof AppError && error.code === 'VOICE_AGENT_NOT_CONFIGURED',
  );
  env.sarvamVoiceAgentApiKey = 'test-dedicated-voice-key';
});

test('requests the signed session URL with the server-side key and configured identifiers', async () => {
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url: String(url), options };
    return new Response(JSON.stringify({
      url: 'wss://voice.sarvam.ai/session?token=short-lived',
      reference_id: 'voice-reference',
    }));
  };

  const result = await getVoiceAgentSignedUrl({
    orgId: 'test-org',
    workspaceId: 'test-workspace',
    appId: 'test-app',
    interactionType: 'call',
  });

  assert.equal(
    request.url,
    'https://apps.sarvam.ai/api/app-runtime/orgs/test-org/workspaces/test-workspace/apps/test-app/url?interaction_type=call',
  );
  assert.equal(request.options.method, 'GET');
  assert.equal(request.options.headers['X-API-Key'], 'test-dedicated-voice-key');
  assert.deepEqual(result, {
    url: 'wss://voice.sarvam.ai/session?token=short-lived',
    reference_id: 'voice-reference',
  });
});

test('rejects attempts to request a session for a different configured app', async () => {
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    return new Response('{}');
  };

  await assert.rejects(
    getVoiceAgentSignedUrl({
      orgId: 'other-org',
      workspaceId: 'test-workspace',
      appId: 'test-app',
      interactionType: 'call',
    }),
    (error) => error instanceof AppError && error.code === 'VOICE_AGENT_INVALID_SESSION',
  );
  assert.equal(fetchCalled, false);
});

test('maps upstream rate limiting and retry guidance without forwarding its body', async () => {
  globalThis.fetch = async () => new Response('private upstream details', {
    status: 429,
    headers: { 'Retry-After': '12' },
  });

  await assert.rejects(
    getVoiceAgentSignedUrl({
      orgId: 'test-org',
      workspaceId: 'test-workspace',
      appId: 'test-app',
      interactionType: 'call',
    }),
    (error) => {
      assert.equal(error.statusCode, 429);
      assert.equal(error.retryAfterSeconds, 12);
      assert.doesNotMatch(error.message, /private upstream details/);
      return true;
    },
  );
});

test('rejects insecure or incomplete signed session responses', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({
    url: 'ws://voice.sarvam.ai/session',
    reference_id: 'voice-reference',
  }));

  await assert.rejects(
    getVoiceAgentSignedUrl({
      orgId: 'test-org',
      workspaceId: 'test-workspace',
      appId: 'test-app',
      interactionType: 'call',
    }),
    (error) => error instanceof AppError && error.code === 'SARVAM_VOICE_AGENT_INVALID_RESPONSE',
  );
});
