const test = require('node:test');
const assert = require('node:assert/strict');
const { VoiceChannelService } = require('../examples/voice-channel-service');

test('removes a temporary channel when it becomes empty', () => {
  const voice = new VoiceChannelService();
  const channel = voice.create('owner', { userLimit: 2 });
  voice.join(channel.id, 'member');
  voice.leave(channel.id, 'member');
  assert.equal(voice.leave(channel.id, 'owner').deleted, true);
});

test('accepts the same member joining again without consuming capacity', () => {
  const voice = new VoiceChannelService();
  const channel = voice.create('owner', { userLimit: 1 });

  assert.deepEqual(voice.join(channel.id, 'owner').members, ['owner']);
  assert.throws(() => voice.join(channel.id, 'member'), /has reached its user limit/);
  assert.throws(() => voice.join(channel.id), /member/);
});
