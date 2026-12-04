const { randomBytes } = require('node:crypto');

function normalizeUserId(userId) {
  const value = String(userId ?? '').trim();
  if (!value) throw new Error('The user is required.');
  return value;
}

class VerificationService {
  constructor({ challengeFactory = () => randomBytes(4).toString('hex').toUpperCase() } = {}) {
    if (typeof challengeFactory !== 'function') throw new Error('The challenge factory is required.');
    this.pending = new Map();
    this.verified = new Set();
    this.challengeFactory = challengeFactory;
  }

  begin(userId, now = Date.now()) {
    const id = normalizeUserId(userId);
    if (this.verified.has(id)) return { status: 'already-verified' };

    const challenge = String(this.challengeFactory()).trim().toUpperCase();
    if (!challenge) throw new Error('The generated challenge is invalid.');
    this.pending.set(id, { challenge, createdAt: now });
    return { status: 'pending', challenge };
  }

  confirm(userId, answer, now = Date.now(), expiresInMs = 300_000) {
    const id = normalizeUserId(userId);
    if (!Number.isFinite(expiresInMs) || expiresInMs <= 0) {
      throw new Error('The confirmation window must be positive.');
    }

    const pending = this.pending.get(id);
    if (!pending || now - pending.createdAt > expiresInMs) {
      this.pending.delete(id);
      return { verified: false, reason: 'expired' };
    }

    if (pending.challenge !== String(answer ?? '').trim().toUpperCase()) {
      return { verified: false, reason: 'invalid-challenge' };
    }

    this.pending.delete(id);
    this.verified.add(id);
    return { verified: true };
  }
}

module.exports = { VerificationService, normalizeUserId };
