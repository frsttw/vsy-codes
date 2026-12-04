const test = require('node:test');
const assert = require('node:assert/strict');
const { PanelState } = require('../examples/panel-state');

test('calculates pages and limits access to the last page', () => {
  const panel = new PanelState(['a', 'b', 'c']);

  assert.deepEqual(panel.page(1, 2), {
    currentPage: 1,
    totalPages: 2,
    items: ['a', 'b'],
    hasPrevious: false,
    hasNext: true
  });
  assert.deepEqual(panel.page(9, 2).items, ['c']);
});

test('isolates items received and returned by the panel', () => {
  const source = [{ name: 'Original' }];
  const panel = new PanelState(source);
  source[0].name = 'Changed outside';

  const page = panel.page();
  page.items[0].name = 'Changed on page';
  assert.equal(panel.page().items[0].name, 'Original');
  assert.throws(() => new PanelState({}), /array/);
});
