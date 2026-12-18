import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { env, isProd } from './config/env.js';
import { getRedis } from './lib/redis.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { contentRoutes } from './routes/content.js';
import { placementRoutes } from './routes/placement.js';
import { roadmapRoutes } from './routes/roadmap.js';
import { attemptsRoutes } from './routes/attempts.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { writingRoutes } from './routes/writing.js';
import { speakingRoutes } from './routes/speaking.js';
import { vocabRoutes } from './routes/vocab.js';
import { pushRoutes } from './routes/push.js';
import { adminRoutes } from './routes/admin.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    bodyLimit: 12 * 1024 * 1024,
    logger: {
      level: isProd ? 'info' : 'debug',
      ...(isProd
        ? {}
        : {
            transport: {
              target: 'pino/file',
              options: { destination: 1 },
            },
          }),
    },
    trustProxy: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());

  await app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  await app.register(cookie);

  const redis = getRedis();
  await app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
    ...(redis ? { redis } : {}),
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0];
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: firstIssue?.message ?? 'Kiritilgan maʼlumotlar noto‘g‘ri',
        details: error.flatten().fieldErrors,
      });
    }

    request.log.error(error);
    const statusCode =
      typeof (error as { statusCode?: number }).statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : 500;

    return reply.status(statusCode).send({
      error: statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
      message:
        statusCode >= 500
          ? 'Serverda ichki xatolik yuz berdi'
          : (error as Error).message,
    });
  });

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(userRoutes);
  await app.register(contentRoutes);
  await app.register(placementRoutes);
  await app.register(roadmapRoutes);
  await app.register(attemptsRoutes);
  await app.register(dashboardRoutes);
  await app.register(writingRoutes);
  await app.register(speakingRoutes);
  await app.register(vocabRoutes);
  await app.register(pushRoutes);
  await app.register(adminRoutes);

  return app;
}
