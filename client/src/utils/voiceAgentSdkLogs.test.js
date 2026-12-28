import test from 'node:test';
import assert from 'node:assert/strict';
import { guardVoiceAgentSdkLogs } from './voiceAgentSdkLogs.js';

test('filters signed session URLs and raw SDK messages, then restores console methods', () => {
  const originalLog = console.log;
  const originalError = console.error;
  const logged = [];
  console.log = (...args) => logged.push(['log', ...args]);
  console.error = (...args) => logged.push(['error', ...args]);

  try {
    const restore = guardVoiceAgentSdkLogs();
    console.log('[SDK] Got signed URL:', 'wss://private-token');
    console.log('[SDK] Final WebSocket URL:', 'wss://private-token');
    console.error('Raw message:', { transcript: 'private conversation' });
    console.log('Safe status message');
    restore();
    console.log('Restored status message');
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }

  assert.deepEqual(logged, [
    ['log', 'Safe status message'],
    ['log', 'Restored status message'],
  ]);
});
