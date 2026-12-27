interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 10_000;
const store = new Map<string, Bucket>();

function pruneExpired(now: number) {
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  // Hard cap to prevent memory exhaustion from random-IP floods
  if (store.size >= MAX_BUCKETS) {
    const excess = store.size - Math.floor(MAX_BUCKETS * 0.8);
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

/**
 * Extracts the best available client IP from incoming request headers.
 */
export function getClientIp(headers: { get(name: string): string | null }): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return "unknown";
}

/**
 * Bounded sliding-window rate limiter for fast per-instance burst protection.
 * Paired with database-backed limits on OTP verification endpoints so bots
 * cannot bypass limits across serverless cold starts or instances.
 */
export function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000,
): { allowed: boolean; remaining: number; resetAt: number; retryAfterSeconds: number } {
  const now = Date.now();
  if (store.size >= MAX_BUCKETS) {
    pruneExpired(now);
  }

  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: 0,
  };
}
