const test = require('node:test');
const assert = require('node:assert/strict');
const { AutomationScheduler } = require('../examples/automation-scheduler');

test('runs only due jobs', async () => {
  const scheduler = new AutomationScheduler();
  let executions = 0;
  scheduler.register({ id: 'announcement', intervalMs: 1_000, run: async () => { executions += 1; } });

  assert.equal((await scheduler.runDue(10_000))[0].status, 'completed');
  assert.equal((await scheduler.runDue(10_500)).length, 0);
  assert.equal(executions, 1);
});

test('rejects invalid time references', async () => {
  const scheduler = new AutomationScheduler();

  await assert.rejects(() => scheduler.runDue(Number.NaN), /time reference must be a finite number/i);
  await assert.rejects(() => scheduler.runDue(Number.POSITIVE_INFINITY), /time reference must be a finite number/i);
});

test('does not overlap executions of the same job', async () => {
  const scheduler = new AutomationScheduler();
  let release;
  let executions = 0;
  const pending = new Promise((resolve) => { release = resolve; });

  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => {
    executions += 1;
    await pending;
  } });

  const firstRun = scheduler.runDue(10_000);
  assert.deepEqual(await scheduler.runDue(10_000), []);
  release();
  assert.deepEqual(await firstRun, [{ id: 'cleanup', status: 'completed' }]);
  assert.equal(executions, 1);
  assert.deepEqual(await scheduler.runDue(11_000), [{ id: 'cleanup', status: 'completed' }]);
  assert.equal(executions, 2);
});

test('records a message when a job fails with a primitive value', async () => {
  const scheduler = new AutomationScheduler();
  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => { throw 'unavailable'; } });

  assert.deepEqual(await scheduler.runDue(10_000), [
    { id: 'cleanup', status: 'failed', error: 'unavailable' },
  ]);
});

test('retries failed jobs only after the next interval', async () => {
  const scheduler = new AutomationScheduler();
  let attempts = 0;
  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => {
    if (++attempts === 1) throw new Error('Unavailable');
  } });

  assert.deepEqual(await scheduler.runDue(10_000), [{ id: 'cleanup', status: 'failed', error: 'Unavailable' }]);
  assert.deepEqual(await scheduler.runDue(10_999), []);
  assert.deepEqual(await scheduler.runDue(11_000), [{ id: 'cleanup', status: 'completed' }]);
  assert.equal(attempts, 2);
});

test('removes jobs without leaving pending executions', async () => {
  const scheduler = new AutomationScheduler();
  let executions = 0;

  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => { executions += 1; } });

  assert.equal(scheduler.unregister('cleanup'), true);
  assert.equal(scheduler.unregister('cleanup'), false);
  assert.deepEqual(await scheduler.runDue(10_000), []);
  assert.equal(executions, 0);
});

test('requires a boolean state when enabling or pausing jobs', () => {
  const scheduler = new AutomationScheduler();
  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => {} });

  scheduler.setEnabled('cleanup', false);
  assert.equal(scheduler.getJob('cleanup').enabled, false);
  assert.throws(() => scheduler.setEnabled('cleanup', 'false'), /Job state/);
});

test('rejects empty or malformed identifiers', () => {
  const scheduler = new AutomationScheduler();

  assert.throws(
    () => scheduler.register({ id: '   ', intervalMs: 1_000, run: async () => {} }),
    /job needs/i,
  );
  assert.throws(
    () => scheduler.register({ id: 42, intervalMs: 1_000, run: async () => {} }),
    /job needs/i,
  );
});

test('normalizes identifiers before storing jobs', () => {
  const scheduler = new AutomationScheduler();

  scheduler.register({ id: '  cleanup  ', intervalMs: 1_000, run: async () => {} });

  assert.equal(scheduler.getJob('cleanup').id, 'cleanup');
  assert.throws(
    () => scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => {} }),
    /already exists/i,
  );
});

test('normalizes identifiers when looking up and removing jobs', () => {
  const scheduler = new AutomationScheduler();

  scheduler.register({ id: 'cleanup', intervalMs: 1_000, run: async () => {} });

  assert.equal(scheduler.getJob('  cleanup  ').id, 'cleanup');
  assert.equal(scheduler.unregister('  cleanup  '), true);
  assert.throws(() => scheduler.getJob('cleanup'), /not found/i);
});
