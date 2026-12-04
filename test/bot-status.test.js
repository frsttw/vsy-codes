const test = require('node:test');
const assert = require('node:assert/strict');
const { createBotStatus } = require('../examples/bot-status');

test('creates a public status with normalized activity', () => {
  assert.deepEqual(createBotStatus('  /help  '), { type: 'custom', activity: '/help' });
});

test('rejects empty or too-long activity', () => {
  assert.throws(() => createBotStatus('   '), /between 1 and 128/i);
  assert.throws(() => createBotStatus('x'.repeat(129)), /between 1 and 128/i);
});
