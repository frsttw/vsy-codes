const test = require('node:test');
const assert = require('node:assert/strict');
const { buildVerificationMessage, buildVerificationEdit } = require('../examples/verification-panel');

test('replaces existing attachments with a single banner when editing', () => {
  const edit = buildVerificationEdit({ description: 'Choose your role.' }, 'assets/banner.png');

  assert.deepEqual(edit.attachments, []);
  assert.deepEqual(edit.files, [{ path: 'assets/banner.png', name: 'verify-banner.png' }]);
  assert.equal(edit.embeds.length, 1);
  assert.equal(edit.embeds[0].image, undefined);
});

test('attaches one local banner to the panel', () => {
  const message = buildVerificationMessage({ description: 'Choose your role.' }, 'assets/verify-banner.png');
  assert.equal(message.attachments.length, 1);
  assert.deepEqual(message.attachments[0], { path: 'assets/verify-banner.png', name: 'verify-banner.png' });
});

test('uses the default description when the panel is empty', () => {
  assert.equal(buildVerificationMessage({}, 'banner.png').embeds[0].description, 'Choose an option.');
});

test('rejects an empty banner path', () => {
  assert.throws(() => buildVerificationMessage({}, '  '), /banner path/i);
});

test('normalizes spaces in the banner path', () => {
  assert.equal(buildVerificationMessage({}, '  assets/banner.png  ').attachments[0].path, 'assets/banner.png');
});

test('rejects a panel that is not an object', () => {
  assert.throws(() => buildVerificationMessage([], 'banner.png'), /verification panel/i);
});

test('rejects description above the limit', () => {
  assert.throws(
    () => buildVerificationMessage({ description: 'x'.repeat(4_097) }, 'banner.png'),
    /4,096 characters/i,
  );
});

test('rejects a remote address as a banner', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'https://example.test/banner.png'),
    /local path/i,
  );
  assert.throws(
    () => buildVerificationMessage({}, 'data:image/png;base64,AAAA'),
    /local path/i,
  );
});

test('rejects a file URI as a banner', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'file:///assets/banner.png'),
    /local path/i,
  );
});

test('rejects a file URI regardless of case', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'FILE:///assets/banner.png'),
    /local path/i,
  );
});

test('accepts an absolute Windows path', () => {
  assert.equal(buildVerificationMessage({}, 'C:\\assets\\banner.png').attachments[0].path, 'C:\\assets\\banner.png');
});

test('rejects control characters in the path', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/banner\u0000.png'),
    /invalid characters/i,
  );
});

test('accepts only a PNG file as the banner', () => {
  assert.equal(buildVerificationMessage({}, 'assets/BANNER.PNG').attachments[0].path, 'assets/BANNER.PNG');
  assert.throws(() => buildVerificationMessage({}, 'assets/banner.jpg'), /PNG file/i);
});

test('rejects directory traversal in the path', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/../private/banner.png'),
    /allowed directory/i,
  );
});

test('rejects wildcards in the banner path', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/*.png'),
    /use wildcards/i,
  );
});

test('rejects reserved characters in the banner name', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/banner|extra.png'),
    /invalid characters/i,
  );
  assert.throws(
    () => buildVerificationMessage({}, 'C:\\assets\\banner<extra>.png'),
    /invalid characters/i,
  );
});

test('rejects segments ending with a period or space', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/folder./banner.png'),
    /end with a period or space/i,
  );
  assert.throws(
    () => buildVerificationMessage({}, 'assets/folder /banner.png'),
    /end with a period or space/i,
  );
});

test('rejects a colon in a relative path', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'assets/banner:extra.png'),
    /invalid characters/i,
  );
});

test('rejects a relative Windows drive path', () => {
  assert.throws(
    () => buildVerificationMessage({}, 'C:banner.png'),
    /local path/i,
  );
});

test('rejects a network path for the banner', () => {
  assert.throws(
    () => buildVerificationMessage({}, '\\\\server\\share\\banner.png'),
    /network path/i,
  );
});

test('rejects a network path with regular slashes', () => {
  assert.throws(
    () => buildVerificationMessage({}, '/server/banner.png'),
    /network path/i,
  );
});

test('rejects absolute path Unix', () => {
  assert.throws(
    () => buildVerificationMessage({}, '/opt/assets/banner.png'),
    /network path/i,
  );
});

test('rejects a banner path above the limit', () => {
  assert.throws(
    () => buildVerificationMessage({}, `${'a'.repeat(257)}.png`),
    /at most 260 characters/i,
  );
});
