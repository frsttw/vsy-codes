const test = require('node:test');
const assert = require('node:assert/strict');
const { MediaLibrary, createRotationKey } = require('../examples/media-library');

test('keeps rotations separate when keys contain separators', () => {
  const library = new MediaLibrary();
  library.add('collection:a', { id: 'one', url: 'https://example.test/one.png' });
  library.add('collection:a', { id: 'two', url: 'https://example.test/two.png' });
  library.add('collection', { id: 'one', url: 'https://example.test/three.png' });

  assert.notEqual(createRotationKey('collection:a', 'scope'), createRotationKey('collection', 'a:scope'));
  const first = library.next(' collection:a ', ' scope ');
  const second = library.next('collection:a', 'scope');
  assert.notEqual(first.id, second.id);
});

test('validates the collection, scope, and media identifier', () => {
  const library = new MediaLibrary();
  assert.throws(() => library.add('', { id: 'one', url: 'https://example.test/one.png' }), /collection/);
  assert.throws(() => library.add('gallery', { id: '', url: 'https://example.test/one.png' }), /item id/);
  assert.throws(() => library.next('gallery', ''), /scope/);
});

test('generates a safe name when the title has no usable characters', () => {
  const library = new MediaLibrary();

  assert.equal(library.sanitizeFileName('***'), 'file');
  assert.equal(library.sanitizeFileName('..'), 'file');
  assert.equal(library.sanitizeFileName('Coffee ready.png'), 'coffee-ready.png');
});

test('avoids reserved Windows names and trailing periods', () => {
  const library = new MediaLibrary();

  assert.equal(library.sanitizeFileName('CON.png'), '_con.png');
  assert.equal(library.sanitizeFileName('LPT1'), '_lpt1');
  assert.equal(library.sanitizeFileName('photo.png...'), 'photo.png');
  assert.equal(library.sanitizeFileName('console.png'), 'console.png');
});
