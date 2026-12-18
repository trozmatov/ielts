import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { prisma } from '@ielts/db';
import {
  gradeSpeakingSubmission,
  gradeWritingSubmission,
} from './engine/grading.js';
import { runContentPipeline } from './engine/pipeline.js';
import { closeCacheRedis } from './lib/redisCache.js';
import { QUEUE_NAMES } from './queues.js';

const redisUrl = process.env.REDIS_URL;

export interface ContentGenerationJobData {
  jobId?: string;
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
  priority?: number;
}

async function startWorker() {
  if (!redisUrl) {
    console.error('REDIS_URL topilmadi. Worker ishga tushirilmadi.');
    process.exit(1);
  }

  const connection = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
  });

  const contentWorker = new Worker<ContentGenerationJobData>(
    QUEUE_NAMES.CONTENT_GENERATION,
    async (job) => {
      console.log(
        `[content-generation] Boshlandi: ${job.id} (${job.data.skill}/${job.data.type} Band ${job.data.band})`
      );
      const result = await runContentPipeline({
        jobId: job.data.jobId,
        skill: job.data.skill,
        type: job.data.type,
        band: job.data.band,
        topic: job.data.topic,
        priority: job.data.priority ?? 0,
      });
      console.log(`[content-generation] Yakunlandi: ${job.id} -> ${result.status}`);
      return result;
    },
    { connection, concurrency: 2 }
  );

  const ttsWorker = new Worker(
    QUEUE_NAMES.TTS_MEDIA,
    async (job) => {
      console.log(`[tts-media] Job qabul qilindi: ${job.id}`, job.data);
      return { status: 'ok' };
    },
    { connection, concurrency: 2 }
  );

  const gradingWorker = new Worker<{ kind: 'writing' | 'speaking'; submissionId: string }>(
    QUEUE_NAMES.AI_GRADING,
    async (job) => {
      console.log(`[ai-grading] Boshlandi: ${job.data.kind}/${job.data.submissionId}`);
      if (job.data.kind === 'writing') {
        await gradeWritingSubmission(job.data.submissionId);
      } else {
        await gradeSpeakingSubmission(job.data.submissionId);
      }
      return { status: 'graded' };
    },
    { connection, concurrency: 3 }
  );

  const workers = [contentWorker, ttsWorker, gradingWorker];

  for (const w of workers) {
    w.on('failed', (job, err) => {
      console.error(`[${w.name}] Job xatolik berdi (${job?.id}):`, err.message);
    });
  }

  console.log('BullMQ Worker servisi ishga tushdi:', Object.values(QUEUE_NAMES));

  const shutdown = async () => {
    console.log('Worker to‘xtatilmoqda...');
    await Promise.all(workers.map((w) => w.close()));
    await closeCacheRedis();
    await connection.quit();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

void startWorker();
