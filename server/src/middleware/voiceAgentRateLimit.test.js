import test from 'node:test';
import assert from 'node:assert/strict';
import { voiceAgentSessionRateLimit } from './voiceAgentRateLimit.js';

test('limits repeated signed-session requests per client IP', () => {
  const clientIp = `test-${Date.now()}-${Math.random()}`;
  let nextCalled = 0;
  const response = {
    headers: {},
    statusCode: 200,
    body: null,
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  const request = { ip: clientIp };

  for (let attempt = 0; attempt < 11; attempt += 1) {
    voiceAgentSessionRateLimit(request, response, () => { nextCalled += 1; });
  }

  assert.equal(nextCalled, 10);
  assert.equal(response.statusCode, 429);
  assert.equal(response.headers['Retry-After'], '60');
  assert.equal(response.body.error.code, 'VOICE_AGENT_RATE_LIMITED');
});
