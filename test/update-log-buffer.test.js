const test = require('node:test');
const assert = require('node:assert/strict');
const { UpdateLogBuffer } = require('../examples/update-log-buffer');

test('keeps the buffer until a successful publication', async () => {
  const buffer = new UpdateLogBuffer();
  buffer.append({ title: 'Shop', description: 'Purchase flow updated.' });

  await assert.rejects(buffer.flush(async () => { throw new Error('Unavailable'); }));
  assert.equal(buffer.snapshot().length, 1);

  const result = await buffer.flush(async (entries) => assert.equal(entries.length, 1));
  assert.deepEqual(result, { published: true, count: 1 });
  assert.equal(buffer.snapshot().length, 0);
});

test('preserves records added during publication', async () => {
  const buffer = new UpdateLogBuffer();
  buffer.append({ title: 'Catalog', description: 'New category available.' });

  await buffer.flush(async () => {
    buffer.append({ title: 'Ranking', description: 'Tie-break criterion revised.' });
  });

  const [entry] = buffer.snapshot();

  assert.deepEqual({
    title: entry.title,
    description: entry.description,
  }, {
    title: 'Ranking',
    description: 'Tie-break criterion revised.',
  });
  assert.ok(Number.isFinite(Date.parse(entry.createdAt)));
});

test('normalizes the date and rejects records with an invalid date', () => {
  const buffer = new UpdateLogBuffer();

  buffer.append({
    title: 'Catalog',
    description: 'New category available.',
    createdAt: '2026-01-01T10:00:00-03:00',
  });

  assert.equal(buffer.snapshot()[0].createdAt, '2026-01-01T13:00:00.000Z');
  assert.throws(
    () => buffer.append({ title: 'Catalog', description: 'New category available.', createdAt: 'invalid' }),
    /record date/
  );
});
