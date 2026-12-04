const test = require('node:test');
const assert = require('node:assert/strict');
const { ModerationService } = require('../examples/moderation-service');

test('detects a blocked term and too many actions', () => {
  const moderation = new ModerationService({ blockedTerms: ['spam'], maxActionsPerWindow: 2 });
  assert.equal(moderation.inspectMessage('No spam here').allowed, false);
  moderation.registerSensitiveAction('user', 1);
  moderation.registerSensitiveAction('user', 2);
  assert.equal(moderation.registerSensitiveAction('user', 3).allowed, false);
});

test('ignores empty terms and normalizes the block list', () => {
  const moderation = new ModerationService({ blockedTerms: ['', '  SPAM  ', 'spam', null] });

  assert.deepEqual(moderation.blockedTerms, ['spam']);
  assert.equal(moderation.inspectMessage('Normal message').allowed, true);
  assert.equal(moderation.inspectMessage('Contains spam').allowed, false);
});
