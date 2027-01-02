const test = require('node:test');
const assert = require('node:assert/strict');
const { RankingService } = require('../examples/ranking-service');

test('calculates level and sorts the leaderboard by XP', () => {
  const ranking = new RankingService({ thresholds: [10, 30], cooldownMs: 0 });
  ranking.awardExperience('ana', 35, 1);
  ranking.awardExperience('bia', 20, 1);

  const leaderboard = ranking.getLeaderboard({ perPage: 10 });
  assert.deepEqual(leaderboard.entries.map((entry) => entry.userId), ['ana', 'bia']);
  assert.equal(leaderboard.entries[0].level, 2);
});

test('respects the XP cooldown', () => {
  const ranking = new RankingService({ cooldownMs: 1_000 });
  assert.equal(ranking.awardExperience('ana', 10, 10_000).awarded, true);
  assert.equal(ranking.awardExperience('ana', 10, 10_500).awarded, false);
});

test('rejects invalid timestamps without awarding XP', () => {
  const ranking = new RankingService({ cooldownMs: 1_000 });

  for (const now of [Number.NaN, Number.POSITIVE_INFINITY, -1, 0.5]) {
    assert.throws(() => ranking.awardExperience('member', 10, now), /time reference/i);
  }

  assert.equal(ranking.getLeaderboard().total, 0);
  assert.equal(ranking.awardExperience('member', 10, 0).awarded, true);
});

test('normalizes XP thresholds without duplicating levels', () => {
  const ranking = new RankingService({ thresholds: [30, 10, 30], cooldownMs: 0 });

  assert.deepEqual(ranking.thresholds, [10, 30]);
  assert.equal(ranking.awardExperience('ana', 35, 1).level, 2);
  assert.throws(() => new RankingService({ thresholds: [0] }), /XP threshold/);
});
