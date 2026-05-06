export class RateLimiter {
  constructor({ limitPerMinute }) {
    this.limitPerMinute = limitPerMinute;
    this.buckets = new Map();
  }

  check(key, now = Date.now()) {
    if (this.limitPerMinute <= 0) return { allowed: true, remaining: Infinity };

    const minute = Math.floor(now / 60000);
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.minute !== minute) {
      this.buckets.set(key, { minute, count: 1 });
      return { allowed: true, remaining: this.limitPerMinute - 1 };
    }

    if (bucket.count >= this.limitPerMinute) {
      return { allowed: false, remaining: 0 };
    }

    bucket.count += 1;
    return { allowed: true, remaining: this.limitPerMinute - bucket.count };
  }
}
