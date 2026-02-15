import { Redis } from "@upstash/redis";

let redis: Redis | null = null;

export function getRedis(): Redis | null {
  if (redis) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return null;
  }

  redis = new Redis({ url, token });
  return redis;
}

/**
 * Sliding window rate limiter using Redis sorted sets.
 * Returns { allowed, remaining, resetMs }.
 * Gracefully skips rate limiting if Redis is not configured.
 */
export async function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetMs: number }> {
  const client = getRedis();

  if (!client) {
    // No Redis configured — allow all requests (dev mode)
    return { allowed: true, remaining: maxRequests, resetMs: 0 };
  }

  const now = Date.now();
  const windowStart = now - windowMs;
  const member = `${now}:${Math.random().toString(36).slice(2, 8)}`;

  const pipeline = client.pipeline();
  pipeline.zremrangebyscore(key, 0, windowStart);
  pipeline.zadd(key, { score: now, member });
  pipeline.zcard(key);
  pipeline.pexpire(key, windowMs);

  const results = await pipeline.exec();
  const count = results[2] as number;

  const allowed = count <= maxRequests;
  const remaining = Math.max(0, maxRequests - count);
  const resetMs = windowMs;

  return { allowed, remaining, resetMs };
}
