import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import mongoose from 'mongoose';
import app from './app.js';
import { env } from './config/env.js';

test('health reports a failed connection and only database-dependent routes return DATABASE_UNAVAILABLE', async () => {
  const originalMongoUri = env.mongodbUri;
  const originalConnect = mongoose.connect;
  const originalConsoleError = console.error;
  let connectionAttempts = 0;

  env.mongodbUri = 'mongodb://unit-test.invalid';
  mongoose.connect = async () => {
    connectionAttempts += 1;
    throw Object.assign(new Error('connection details must not reach clients'), {
      name: 'MongoServerSelectionError',
      code: 'ECONNREFUSED',
    });
  };
  console.error = () => {};

  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthResponse = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthResponse.status, 200);
    assert.equal((await healthResponse.json()).database, 'disconnected');

    for (const path of ['/api/plans', '/api/tasks', '/api/goals']) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error.code, 'DATABASE_UNAVAILABLE');
    }

    const invalidAgentResponse = await fetch(`${baseUrl}/api/agent/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(invalidAgentResponse.status, 400);
    assert.equal((await invalidAgentResponse.json()).error.code, 'INVALID_INPUT');

    const transcriptionResponse = await fetch(`${baseUrl}/api/agent/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(transcriptionResponse.status, 400);
    assert.equal((await transcriptionResponse.json()).error.code, 'AUDIO_REQUIRED');

    const speechResponse = await fetch(`${baseUrl}/api/agent/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(speechResponse.status, 400);
    assert.equal((await speechResponse.json()).error.code, 'TTS_TEXT_REQUIRED');

    const voiceResponse = await fetch(`${baseUrl}/api/agent/voice/config`);
    const voiceBody = await voiceResponse.json();
    assert.ok(voiceResponse.ok || voiceBody.error?.code === 'VOICE_AGENT_NOT_CONFIGURED');

    const documentResponse = await fetch(`${baseUrl}/api/documents/parse/unknown-job-123`);
    assert.equal(documentResponse.status, 404);
    assert.equal((await documentResponse.json()).error.code, 'DOCUMENT_JOB_NOT_FOUND');
    assert.equal(connectionAttempts, 4);
  } finally {
    env.mongodbUri = originalMongoUri;
    mongoose.connect = originalConnect;
    console.error = originalConsoleError;
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
