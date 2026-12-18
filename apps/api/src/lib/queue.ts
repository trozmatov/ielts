import { Queue } from 'bullmq';
import { JobStatus, Skill, prisma } from '@ielts/db';
import { env } from '../config/env.js';
import { getRedis } from './redis.js';

let contentQueue: Queue | null = null;
let gradingQueue: Queue | null = null;

function getContentQueue(): Queue | null {
  if (!env.REDIS_URL) return null;
  if (!contentQueue) {
    const redis = getRedis();
    if (!redis) return null;
    contentQueue = new Queue('content-generation', {
      connection: redis.duplicate({ maxRetriesPerRequest: null }),
    });
  }
  return contentQueue;
}

function getGradingQueue(): Queue | null {
  if (!env.REDIS_URL) return null;
  if (!gradingQueue) {
    const redis = getRedis();
    if (!redis) return null;
    gradingQueue = new Queue('ai-grading', {
      connection: redis.duplicate({ maxRetriesPerRequest: null }),
    });
  }
  return gradingQueue;
}

export async function enqueueGradingJob(params: {
  kind: 'writing' | 'speaking';
  submissionId: string;
}): Promise<boolean> {
  const queue = getGradingQueue();
  if (!queue) return false;
  await queue.add('grade-submission', params, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 4000 },
  });
  return true;
}

export async function enqueueContentGenerationJob(params: {
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
  priority?: number;
}): Promise<{ jobId: string; queued: boolean }> {
  const priority = params.priority ?? 10;

  const jobRecord = await prisma.generationJob.create({
    data: {
      skill: params.skill as Skill,
      type: params.type,
      band: params.band,
      topic: params.topic,
      priority,
      status: JobStatus.QUEUED,
      logs: [],
    },
  });

  const queue = getContentQueue();
  if (!queue) {
    return { jobId: jobRecord.id, queued: false };
  }

  await queue.add(
    'generate-content',
    {
      jobId: jobRecord.id,
      skill: params.skill,
      type: params.type,
      band: params.band,
      topic: params.topic,
      priority,
    },
    {
      priority: Math.max(1, 20 - priority),
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    }
  );

  return { jobId: jobRecord.id, queued: true };
}
