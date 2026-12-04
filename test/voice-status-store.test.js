const test = require('node:test');
const assert = require('node:assert/strict');
const { VoiceStatusStore, normalizeStatus } = require('../examples/voice-status-store');

test('validates and normalizes status text', () => {
  assert.equal(normalizeStatus('  Live music  '), 'Live music');
  assert.equal(normalizeStatus(' '), null);
  assert.equal(normalizeStatus('x'.repeat(501)), null);
});

test('keeps distinct keys when identifiers contain separators', () => {
  const store = new VoiceStatusStore();
  store.set('community:main', 'room', 'Primary');
  store.set('community', 'main:room', 'Alternative');

  assert.equal(store.get('community:main', 'room').status, 'Primary');
  assert.equal(store.get('community', 'main:room').status, 'Alternative');
  assert.equal(store.list().length, 2);
});

test('keeps status separate by scope and channel', () => {
  const store = new VoiceStatusStore();
  store.set('community-a', 'room-1', 'Online');
  store.set('community-b', 'room-1', 'Live');

  assert.equal(store.get('community-a', 'room-1').status, 'Online');
  assert.equal(store.list().length, 2);
  assert.equal(store.remove('community-a', 'room-1'), true);
  assert.equal(store.get('community-a', 'room-1'), null);
});

test('normalizes identifiers in every operation', () => {
  const store = new VoiceStatusStore();
  store.set('  community-a  ', '  room-1  ', 'Online');

  assert.equal(store.get('community-a', 'room-1').status, 'Online');
  assert.equal(store.remove(' community-a ', ' room-1 '), true);
  assert.equal(store.get('community-a', 'room-1'), null);
  assert.equal(store.remove(' ', 'room-1'), false);
});

test('rejects empty or overlong identifiers', () => {
  const store = new VoiceStatusStore();

  assert.throws(() => store.set('', 'room-1', 'Online'), /scope and channel/);
  assert.throws(() => store.set('community-a', 'x'.repeat(129), 'Online'), /scope and channel/);
});

test('clears all statuses from a removed scope', () => {
  const store = new VoiceStatusStore();
  store.set('community-a', 'room-1', 'Online');
  store.set('community-a', 'room-2', 'Live');
  store.set('community-b', 'room-1', 'Available');

  assert.equal(store.clearScope(' community-a '), 2);
  assert.deepEqual(store.list(), [{ scope: 'community-b', channel: 'room-1', status: 'Available' }]);
  assert.equal(store.clearScope('community-a'), 0);
});
