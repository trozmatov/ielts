import type { FastifyInstance } from 'fastify';
import { prisma } from '@ielts/db';
import { getRedis } from '../lib/redis.js';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    let dbStatus: 'ok' | 'down' = 'down';
    let redisStatus: 'ok' | 'down' | 'disabled' = 'disabled';

    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'ok';
    } catch {
      dbStatus = 'down';
    }

    const redis = getRedis();
    if (redis) {
      try {
        if (redis.status === 'wait') {
          await redis.connect();
        }
        const pong = await redis.ping();
        redisStatus = pong === 'PONG' ? 'ok' : 'down';
      } catch {
        redisStatus = 'down';
      }
    }

    const isHealthy = dbStatus === 'ok' && redisStatus !== 'down';

    return reply.status(isHealthy ? 200 : 503).send({
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        db: dbStatus,
        redis: redisStatus,
      },
    });
  });
}
