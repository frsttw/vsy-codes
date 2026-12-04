function createBotStatus(activity = '/help') {
  const normalized = String(activity ?? '').trim();
  if (!normalized || normalized.length > 128) {
    throw new Error('Bot activity must be between 1 and 128 characters.');
  }
  return { type: 'custom', activity: normalized };
}

module.exports = { createBotStatus };
