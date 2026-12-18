import crypto from 'node:crypto';
import { Redis } from 'ioredis';
import { workerEnv } from '../config/env.js';

let redisClient: Redis | null = null;

function getCacheRedis(): Redis | null {
  if (!workerEnv.REDIS_URL) return null;
  if (!redisClient) {
    redisClient = new Redis(workerEnv.REDIS_URL, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
    });
    redisClient.on('error', () => undefined);
  }
  return redisClient;
}

export function makeCacheKey(prefix: string, payload: unknown): string {
  const digest = crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 24);
  return `ielts:${prefix}:${digest}`;
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  const redis = getCacheRedis();
  if (!redis) return null;
  try {
    if (redis.status === 'wait') await redis.connect();
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setCachedJson(
  key: string,
  value: unknown,
  ttlSec = 60 * 60 * 6
): Promise<void> {
  const redis = getCacheRedis();
  if (!redis) return;
  try {
    if (redis.status === 'wait') await redis.connect();
    await redis.set(key, JSON.stringify(value), 'EX', ttlSec);
  } catch {
    // ignore cache failures
  }
}

export async function closeCacheRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit().catch(() => undefined);
    redisClient = null;
  }
}
