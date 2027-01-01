const test = require('node:test');
const assert = require('node:assert/strict');
const { ConfigStore, normalizeScopeId } = require('../examples/config-store');

test('keeps isolated copies for each scope', () => {
  const store = new ConfigStore({ enabled: true, nested: { level: 1 } });
  const initial = store.get(' community-a ');
  initial.nested.level = 9;

  assert.equal(store.get('community-a').nested.level, 1);
  assert.deepEqual(store.update('community-a', { enabled: false }), {
    enabled: false,
    nested: { level: 1 }
  });
  assert.equal(store.get('community-b').enabled, true);
});

test('normalizes and validates scope identifiers', () => {
  const store = new ConfigStore();
  assert.equal(normalizeScopeId('  community-a  '), 'community-a');
  assert.throws(() => store.get(''), /scope identifier/);
  assert.throws(() => store.remove('x'.repeat(129)), /scope identifier/);
});

test('resets a scope to the default configuration without sharing references', () => {
  const store = new ConfigStore({ enabled: true, nested: { level: 1 } });
  store.update('community-a', { enabled: false });

  const reset = store.reset('community-a');
  reset.nested.level = 9;

  assert.deepEqual(store.get('community-a'), { enabled: true, nested: { level: 1 } });
});

test('copies nested updates before storing them', () => {
  const store = new ConfigStore({ nested: { level: 1 } });
  const patch = { nested: { level: 2 } };
  const updated = store.update('community-a', patch);

  patch.nested.level = 3;
  updated.nested.level = 4;

  assert.equal(store.get('community-a').nested.level, 2);
  assert.equal(store.get('community-b').nested.level, 1);
});
