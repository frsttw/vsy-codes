const MAX_KEY_LENGTH = 128;

function normalizeKey(value, label) {
  const key = String(value ?? '').trim();
  if (!key || key.length > MAX_KEY_LENGTH) {
    throw new Error(`${label} is required and must be at most ${MAX_KEY_LENGTH} characters.`);
  }
  return key;
}

function createRotationKey(collection, scopeId) {
  return `${collection.length}:${collection}${scopeId.length}:${scopeId}`;
}

class MediaLibrary {
  constructor() {
    this.itemsByCollection = new Map();
    this.lastItemByScope = new Map();
  }

  add(collection, item) {
    const normalizedCollection = normalizeKey(collection, 'The collection');
    const id = normalizeKey(item?.id, 'The item id');
    const url = String(item?.url ?? '').trim();
    if (!url) throw new Error('The item URL is required.');

    const items = this.itemsByCollection.get(normalizedCollection) ?? [];
    if (items.some((current) => current.id === id)) {
      throw new Error('An item with this id already exists in the collection.');
    }

    items.push({ id, url, label: item.label?.trim() || null });
    this.itemsByCollection.set(normalizedCollection, items);
  }

  next(collection, scopeId) {
    const normalizedCollection = normalizeKey(collection, 'The collection');
    const normalizedScope = normalizeKey(scopeId, 'The scope');
    const items = this.itemsByCollection.get(normalizedCollection) ?? [];
    if (!items.length) throw new Error('The collection has no items.');

    const key = createRotationKey(normalizedCollection, normalizedScope);
    const previousId = this.lastItemByScope.get(key);
    const candidates = items.length === 1 ? items : items.filter((item) => item.id !== previousId);
    const item = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastItemByScope.set(key, item.id);
    return { ...item };
  }

  sanitizeFileName(fileName) {
    const sanitized = fileName
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/\.+$/g, '')
      .toLowerCase();

    if (!sanitized) return 'file';
    return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(sanitized)
      ? `_${sanitized}`
      : sanitized;
  }
}

module.exports = { MediaLibrary, createRotationKey, normalizeKey };
