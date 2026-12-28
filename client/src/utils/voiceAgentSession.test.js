import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoiceAgentInteractionConfig,
  getVoiceAgentErrorMessage,
  VOICE_AGENT_LANGUAGES,
} from './voiceAgentSession.js';

test('builds browser SDK configuration without any credential fields', () => {
  const config = buildVoiceAgentInteractionConfig({
    org_id: 'org',
    workspace_id: 'workspace',
    app_id: 'app',
  }, 'Kannada', 'momentum-session-test');

  assert.deepEqual(config, {
    org_id: 'org',
    workspace_id: 'workspace',
    app_id: 'app',
    user_identifier: 'momentum-session-test',
    user_identifier_type: 'custom',
    interaction_type: 'call',
    input_sample_rate: 16000,
    output_sample_rate: 16000,
    initial_language_name: 'Kannada',
  });
  assert.equal(Object.hasOwn(config, 'apiKey'), false);
  assert.equal(VOICE_AGENT_LANGUAGES.length, 11);
});

test('rejects incomplete or unsupported browser session configuration', () => {
  assert.throws(
    () => buildVoiceAgentInteractionConfig({ app_id: 'app' }, 'English', 'session'),
    /configuration is incomplete/,
  );
  assert.throws(
    () => buildVoiceAgentInteractionConfig({
      org_id: 'org',
      workspace_id: 'workspace',
      app_id: 'app',
    }, 'Unsupported', 'session'),
    /supported Voice Agents starting language/,
  );
});

test('shows actionable microphone and retry feedback without exposing raw SDK errors', () => {
  assert.match(
    getVoiceAgentErrorMessage({ name: 'NotAllowedError' }),
    /Allow microphone access/,
  );
  assert.match(
    getVoiceAgentErrorMessage(new DOMException('', 'NotFoundError')),
    /No microphone was found/,
  );
  assert.match(
    getVoiceAgentErrorMessage({ name: 'NotFoundError', status: 404, message: 'private URL token' }),
    /configured Sarvam Voice Agent app was not found/,
  );
  assert.match(
    getVoiceAgentErrorMessage({ name: 'RateLimitError', retryAfter: 9 }),
    /9 seconds/,
  );
  assert.equal(
    getVoiceAgentErrorMessage({ message: 'wss://private-token' }),
    'The live voice connection failed. Check your connection and try again.',
  );
});
