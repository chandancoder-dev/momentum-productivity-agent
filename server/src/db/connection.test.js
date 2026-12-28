import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDatabase } from './connection.js';

test('shares concurrent attempts, propagates failures, retries on the next call, and reuses success', async () => {
  const originalConnect = mongoose.connect;
  const originalUri = env.mongodbUri;
  const originalConsole = {
    error: console.error,
    log: console.log,
    warn: console.warn,
  };
  const diagnostics = [];
  const connectionError = Object.assign(new Error('diagnostic-only-secret-marker'), {
    name: 'MongoServerSelectionError',
    code: 'ECONNREFUSED',
  });
  let attempts = 0;

  env.mongodbUri = 'mongodb://unit-test.invalid';
  console.error = (...args) => diagnostics.push(args);
  console.log = () => {};
  console.warn = () => {};
  mongoose.connect = (uri, options) => {
    attempts += 1;
    assert.equal(uri, env.mongodbUri);
    assert.deepEqual(options, { serverSelectionTimeoutMS: 5000 });
    if (attempts === 1 || attempts === 3) return Promise.reject(connectionError);
    return new Promise((resolve) => {
      setTimeout(() => resolve(mongoose), 5);
    });
  };

  try {
    await assert.rejects(connectDatabase(), (error) => error === connectionError);
    assert.equal(attempts, 1);

    const connections = await Promise.all([
      connectDatabase(),
      connectDatabase(),
      connectDatabase(),
    ]);
    assert.equal(attempts, 2);
    assert.ok(connections.every((connection) => connection === mongoose.connection));
    assert.equal(await connectDatabase(), mongoose.connection);
    assert.equal(attempts, 2);

    mongoose.connection.emit('disconnected');
    await assert.rejects(connectDatabase(), (error) => error === connectionError);
    assert.equal(attempts, 3);

    assert.equal(await connectDatabase(), mongoose.connection);
    assert.equal(attempts, 4);
    assert.doesNotMatch(JSON.stringify(diagnostics), /diagnostic-only-secret-marker|unit-test\.invalid/);
    assert.ok(diagnostics.some(([, details]) =>
      details?.name === 'MongoServerSelectionError' && details?.code === 'ECONNREFUSED'));
  } finally {
    mongoose.connection.emit('disconnected');
    mongoose.connect = originalConnect;
    env.mongodbUri = originalUri;
    console.error = originalConsole.error;
    console.log = originalConsole.log;
    console.warn = originalConsole.warn;
  }
});
