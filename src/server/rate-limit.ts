// In-memory sliding-window rate limiter for authentication & abuse protection.
// For multi-instance deployments, swap the backing Map for Upstash Redis / Redis INCR.

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const cur = buckets.get(key);

  if (!cur || now > cur.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }

  if (cur.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }

  cur.count += 1;
  return { allowed: true, remaining: maxRequests - cur.count, retryAfterSec: 0 };
}

export function isRateLimited(key: string, maxRequests: number): {
  blocked: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || now > cur.resetAt) return { blocked: false, retryAfterSec: 0 };
  if (cur.count >= maxRequests) {
    return {
      blocked: true,
      retryAfterSec: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)),
    };
  }
  return { blocked: false, retryAfterSec: 0 };
}

export function recordRateFailure(key: string, windowMs: number) {
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || now > cur.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    cur.count += 1;
  }
}

export function clearRateFailures(key: string) {
  buckets.delete(key);
}

