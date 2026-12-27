import test from 'node:test';
import assert from 'node:assert/strict';
import { getHealthStatus } from './healthStatus.js';

test('distinguishes API and database connectivity', () => {
  assert.equal(getHealthStatus({ status: 'ok', database: 'connected' }), 'connected');
  assert.equal(getHealthStatus({ status: 'ok', database: 'disconnected' }), 'database-disconnected');
  assert.equal(getHealthStatus({ status: 'ok', database: 'configuration_required' }), 'database-disconnected');
  assert.equal(getHealthStatus(null), 'unavailable');
  assert.equal(getHealthStatus({ status: 'failed', database: 'connected' }), 'unavailable');
});
