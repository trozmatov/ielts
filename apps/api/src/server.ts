import { prisma } from '@ielts/db';
import { buildApp } from './app.js';
import { env } from './config/env.js';
import { closeRedis } from './lib/redis.js';

async function start() {
  const app = await buildApp();

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'API server to‘xtatilmoqda');
    await app.close();
    await closeRedis();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' });
    app.log.info(`API server http://0.0.0.0:${env.PORT} portida ishga tushdi`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void start();
