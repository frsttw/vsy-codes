const test = require('node:test');
const assert = require('node:assert/strict');
const { EconomyService } = require('../examples/economy-service');

test('moves balances and prevents transfers above the available amount', () => {
  const economy = new EconomyService();
  economy.credit('ana', 500);

  economy.deposit('ana', 200);
  assert.deepEqual(economy.snapshot('ana').wallet, 300);
  assert.deepEqual(economy.snapshot('ana').bank, 200);

  economy.transfer('ana', 'bia', 100);
  assert.equal(economy.snapshot('bia').wallet, 100);
  assert.throws(() => economy.transfer('ana', 'bia', 500), /Insufficient balance/);
});

test('grants the daily reward once per period', () => {
  const economy = new EconomyService({ dailyReward: 50, dailyCooldownMs: 1_000 });

  assert.equal(economy.claimDaily('ana', 10_000).claimed, true);
  assert.equal(economy.claimDaily('ana', 10_500).claimed, false);
  assert.equal(economy.snapshot('ana').wallet, 50);
});

test('keeps inventory items isolated from snapshot mutations', () => {
  const economy = new EconomyService();
  economy.credit('member', 100);
  const snapshot = economy.buyItem('member', { id: 'badge', name: 'Badge', price: 25 });

  snapshot.inventory[0].name = 'Changed';
  snapshot.inventory.push({ id: 'extra', name: 'Extra' });

  assert.deepEqual(economy.snapshot('member').inventory, [{ id: 'badge', name: 'Badge' }]);
});

test('grants the first daily reward at the start of the clock', () => {
  const economy = new EconomyService({ dailyReward: 50, dailyCooldownMs: 1_000 });

  assert.equal(economy.claimDaily('ana', 0).claimed, true);
  assert.equal(economy.claimDaily('ana', 500).claimed, false);
});

test('rejects invalid daily timestamps without granting a reward', () => {
  const economy = new EconomyService({ dailyReward: 50 });

  for (const now of [Number.NaN, Number.POSITIVE_INFINITY, -1, 0.5]) {
    assert.throws(() => economy.claimDaily('member', now), /time reference/i);
  }

  assert.equal(economy.snapshot('member').wallet, 0);
  assert.equal(economy.claimDaily('member', 0).claimed, true);
});
