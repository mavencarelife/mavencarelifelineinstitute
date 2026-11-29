import { createHmac } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const WINDOW_MS = 15 * 60 * 1000;
const REQUEST_LIMIT = 5;

function hashIdentifier(identifier, secret) {
  return createHmac('sha256', secret).update(identifier).digest('hex');
}

function createLocalRateLimiter(secret) {
  const requestsByIdentifier = new Map();

  return async (identifier) => {
    const now = Date.now();
    const key = hashIdentifier(identifier, secret);
    const requests = (requestsByIdentifier.get(key) || []).filter((time) => now - time < WINDOW_MS);

    if (requests.length >= REQUEST_LIMIT) {
      requestsByIdentifier.set(key, requests);
      return {
        available: true,
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((requests[0] + WINDOW_MS - now) / 1000))
      };
    }

    requests.push(now);
    requestsByIdentifier.set(key, requests);
    return { available: true, allowed: true, retryAfterSeconds: 0 };
  };
}

export function createRateLimiter(env = process.env) {
  const isProduction = env.NODE_ENV === 'production' || env.VERCEL === '1';
  const secret = env.RATE_LIMIT_HMAC_SECRET;
  const redisUrl = env.UPSTASH_REDIS_REST_URL;
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken && secret) {
    let limiter;

    return async (identifier) => {
      if (!limiter) {
        limiter = new Ratelimit({
          redis: new Redis({ url: redisUrl, token: redisToken }),
          limiter: Ratelimit.slidingWindow(REQUEST_LIMIT, '15 m'),
          prefix: 'maven-care:course-enquiry'
        });
      }
      const result = await limiter.limit(hashIdentifier(identifier, secret));
      return {
        available: true,
        allowed: result.success,
        retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))
      };
    };
  }

  if (isProduction) {
    return async () => ({ available: false, allowed: false, retryAfterSeconds: 0 });
  }

  return createLocalRateLimiter(secret || 'maven-care-local-development-rate-limit');
}
