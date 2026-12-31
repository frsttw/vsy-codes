class EconomyService {
  constructor({ dailyReward = 250, dailyCooldownMs = 86_400_000 } = {}) {
    this.dailyReward = dailyReward;
    this.dailyCooldownMs = dailyCooldownMs;
    this.accounts = new Map();
  }

  getAccount(userId) {
    if (!this.accounts.has(userId)) {
      this.accounts.set(userId, {
        wallet: 0,
        bank: 0,
        inventory: [],
        lastDailyAt: null,
      });
    }

    return this.accounts.get(userId);
  }

  deposit(userId, amount) {
    const account = this.getAccount(userId);
    this.assertPositiveAmount(amount);

    if (account.wallet < amount) {
      throw new Error('Insufficient wallet balance.');
    }

    account.wallet -= amount;
    account.bank += amount;
    return this.snapshot(userId);
  }

  withdraw(userId, amount) {
    const account = this.getAccount(userId);
    this.assertPositiveAmount(amount);

    if (account.bank < amount) {
      throw new Error('Insufficient bank balance.');
    }

    account.bank -= amount;
    account.wallet += amount;
    return this.snapshot(userId);
  }

  transfer(fromUserId, toUserId, amount) {
    if (fromUserId === toUserId) {
      throw new Error('Cannot transfer to the same account.');
    }

    const sender = this.getAccount(fromUserId);
    const recipient = this.getAccount(toUserId);
    this.assertPositiveAmount(amount);

    if (sender.wallet < amount) {
      throw new Error('Insufficient balance for the transfer.');
    }

    sender.wallet -= amount;
    recipient.wallet += amount;

    return {
      from: this.snapshot(fromUserId),
      to: this.snapshot(toUserId),
    };
  }

  claimDaily(userId, now = Date.now()) {
    if (!Number.isSafeInteger(now) || now < 0) {
      throw new Error('The time reference must be a non-negative safe integer.');
    }

    const account = this.getAccount(userId);
    const availableAt = account.lastDailyAt === null
      ? now
      : account.lastDailyAt + this.dailyCooldownMs;

    if (now < availableAt) {
      return { claimed: false, availableAt };
    }

    account.wallet += this.dailyReward;
    account.lastDailyAt = now;
    return { claimed: true, reward: this.dailyReward, account: this.snapshot(userId) };
  }

  buyItem(userId, item) {
    const account = this.getAccount(userId);

    if (!item?.id || !item?.name) {
      throw new Error('The item must have an id and name.');
    }

    this.assertPositiveAmount(item.price);

    if (account.wallet < item.price) {
      throw new Error('Insufficient balance to buy this item.');
    }

    if (account.inventory.some((ownedItem) => ownedItem.id === item.id)) {
      throw new Error('This item already belongs to the user.');
    }

    account.wallet -= item.price;
    account.inventory.push({ id: item.id, name: item.name });
    return this.snapshot(userId);
  }

  credit(userId, amount) {
    this.assertPositiveAmount(amount);
    const account = this.getAccount(userId);
    account.wallet += amount;
    return this.snapshot(userId);
  }

  snapshot(userId) {
    const account = this.getAccount(userId);
    return {
      wallet: account.wallet,
      bank: account.bank,
      inventory: account.inventory.map((item) => ({ ...item })),
      lastDailyAt: account.lastDailyAt,
    };
  }

  assertPositiveAmount(amount) {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new Error('The amount must be a positive integer.');
    }
  }
}

module.exports = { EconomyService };
