class AutomationScheduler {
  constructor() {
    this.jobs = new Map();
  }

  register({ id, intervalMs, run }) {
    if (typeof id !== 'string' || !id.trim() || !Number.isInteger(intervalMs) || intervalMs <= 0 || typeof run !== 'function') {
      throw new Error('A job needs an id, a positive interval, and a run function.');
    }

    const normalizedId = id.trim();

    if (this.jobs.has(normalizedId)) {
      throw new Error('A job with this id already exists.');
    }

    this.jobs.set(normalizedId, { id: normalizedId, intervalMs, run, nextRunAt: 0, enabled: true, running: false });
  }

  async runDue(now = Date.now()) {
    if (!Number.isFinite(now)) {
      throw new Error('The time reference must be a finite number.');
    }

    const results = [];

    for (const job of this.jobs.values()) {
      if (!job.enabled || job.running || now < job.nextRunAt) continue;

      job.running = true;
      try {
        await job.run();
        job.nextRunAt = now + job.intervalMs;
        results.push({ id: job.id, status: 'completed' });
      } catch (error) {
        job.nextRunAt = now + job.intervalMs;
        const message = error instanceof Error ? error.message : String(error);
        results.push({ id: job.id, status: 'failed', error: message });
      } finally {
        job.running = false;
      }
    }

    return results;
  }

  setEnabled(id, enabled) {
    if (typeof enabled !== 'boolean') {
      throw new Error('Job state must be boolean.');
    }

    const job = this.getJob(id);
    job.enabled = enabled;
  }

  unregister(id) {
    return this.jobs.delete(normalizeJobId(id));
  }

  getJob(id) {
    const job = this.jobs.get(normalizeJobId(id));
    if (!job) throw new Error('Job not found.');
    return job;
  }
}

function normalizeJobId(id) {
  return typeof id === 'string' ? id.trim() : id;
}

module.exports = { AutomationScheduler };
