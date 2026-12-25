export type RateLimitDecision = {
  allowed: boolean;
  retryAfterSeconds: number;
};

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const DEFAULT_LIMIT = 6;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_KEYS = 1_000;

export class FixedWindowRateLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(
    private readonly limit = DEFAULT_LIMIT,
    private readonly windowMs = DEFAULT_WINDOW_MS,
  ) {}

  check(key: string, now = Date.now()): RateLimitDecision {
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      this.setBucket(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (bucket.count >= this.limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1_000)),
      };
    }

    bucket.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  reset() {
    this.buckets.clear();
  }

  private setBucket(key: string, bucket: RateLimitBucket) {
    if (!this.buckets.has(key) && this.buckets.size >= MAX_TRACKED_KEYS) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey) this.buckets.delete(oldestKey);
    }

    this.buckets.set(key, bucket);
  }
}

export const createSiteRateLimiter = new FixedWindowRateLimiter();

export function clientRateLimitKey(headerValue: string | null): string {
  const forwardedFor = headerValue?.split(',')[0]?.trim();
  return forwardedFor || 'unknown-client';
}
