class VoiceChannelService {
  constructor() {
    this.channels = new Map();
    this.nextId = 1;
  }

  create(ownerId, { name = 'Temporary room', userLimit = 0 } = {}) {
    if (!ownerId) throw new Error('The channel owner is required.');
    if (!Number.isInteger(userLimit) || userLimit < 0) throw new Error('The user limit is invalid.');

    const channel = {
      id: `VC-${this.nextId++}`,
      ownerId,
      name,
      userLimit,
      members: new Set([ownerId]),
    };
    this.channels.set(channel.id, channel);
    return this.serialize(channel);
  }

  join(channelId, memberId) {
    const channel = this.getChannel(channelId);

    if (!memberId) throw new Error('The member is required.');
    if (channel.members.has(memberId)) return this.serialize(channel);

    if (channel.userLimit && channel.members.size >= channel.userLimit) {
      throw new Error('The channel has reached its user limit.');
    }

    channel.members.add(memberId);
    return this.serialize(channel);
  }

  rename(channelId, requesterId, name) {
    const channel = this.getChannel(channelId);
    if (channel.ownerId !== requesterId) throw new Error('Only the owner can rename the channel.');
    if (!name?.trim()) throw new Error('The channel name is required.');

    channel.name = name.trim();
    return this.serialize(channel);
  }

  leave(channelId, memberId) {
    const channel = this.getChannel(channelId);
    channel.members.delete(memberId);

    if (channel.members.size === 0) {
      this.channels.delete(channelId);
      return { deleted: true };
    }

    return this.serialize(channel);
  }

  getChannel(channelId) {
    const channel = this.channels.get(channelId);
    if (!channel) throw new Error('Channel not found.');
    return channel;
  }

  serialize(channel) {
    return { ...channel, members: [...channel.members] };
  }
}

module.exports = { VoiceChannelService };
