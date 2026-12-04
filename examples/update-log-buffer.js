class UpdateLogBuffer {
  constructor() {
    this.entries = [];
  }

  append({ title, description, createdAt = new Date().toISOString() }) {
    if (!title?.trim() || !description?.trim()) {
      throw new Error('Title and description are required.');
    }

    const timestamp = new Date(createdAt);
    if (Number.isNaN(timestamp.getTime())) {
      throw new Error('The record date is invalid.');
    }

    this.entries.push({
      title: title.trim(),
      description: description.trim(),
      createdAt: timestamp.toISOString(),
    });
  }

  snapshot() {
    return this.entries.map((entry) => ({ ...entry }));
  }

  async flush(publish) {
    if (typeof publish !== 'function') throw new Error('The publish function is required.');
    if (!this.entries.length) return { published: false, count: 0 };

    const batch = this.snapshot();
    await publish(batch);
    this.entries.splice(0, batch.length);
    return { published: true, count: batch.length };
  }
}

module.exports = { UpdateLogBuffer };
