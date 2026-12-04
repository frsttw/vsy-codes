const test = require('node:test');
const assert = require('node:assert/strict');
const { IntegrationGateway } = require('../examples/integration-gateway');

test('validates the required adapters', () => {
  assert.throws(() => new IntegrationGateway({}), /text client/);
  assert.throws(() => new IntegrationGateway({ textClient: { complete() {} } }), /music client/);
});

test('normalizes inputs and returns only public track fields', async () => {
  const calls = [];
  const gateway = new IntegrationGateway({
    textClient: { complete: async payload => payload.content },
    musicClient: {
      search: async query => {
        calls.push(query);
        return [{ title: 'Track', author: 'Artist', duration: 180, internalUrl: 'hidden' }];
      }
    }
  });

  assert.equal(await gateway.processText('  Hello  '), 'Hello');
  assert.deepEqual(await gateway.searchTrack('  ambient  '), [{ title: 'Track', author: 'Artist', duration: 180 }]);
  assert.deepEqual(calls, ['ambient']);
  await assert.rejects(() => gateway.searchTrack(''), /search query/);
});
