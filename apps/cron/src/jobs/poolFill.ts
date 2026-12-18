import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { ContentStatus, JobStatus, Skill, prisma } from '@ielts/db';
import {
  INTEREST_TOPICS,
  LISTENING_TYPES,
  READING_TYPES,
} from '@ielts/shared';

const BAND_BUCKETS = [5.0, 6.0, 7.0, 8.0] as const;

export async function runPoolFillCron(): Promise<void> {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.warn('[cron:pool-fill] REDIS_URL topilmadi, navbatga qo‘shish o‘tkazib yuborildi.');
    return;
  }

  const minPool = Number(process.env.MIN_POOL_PER_BUCKET ?? 20);
  const maxEnqueuePerRun = Number(process.env.CRON_MAX_ENQUEUE ?? 40);
  const dailyBudgetUsd = Number(process.env.DAILY_AI_BUDGET_USD ?? 5);

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const agg = await prisma.costLog.aggregate({
    where: { date: { gte: startOfDay } },
    _sum: { costUsd: true },
  });
  const spent = Number(agg._sum.costUsd ?? 0);
  if (spent >= dailyBudgetUsd) {
    console.log(
      `[cron:pool-fill] Kunlik AI budjeti ($${dailyBudgetUsd}) tugagan ($${spent.toFixed(4)}).`
    );
    return;
  }

  const existingCounts = await prisma.contentItem.groupBy({
    by: ['skill', 'type', 'band'],
    where: {
      status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] },
      skill: { in: [Skill.READING, Skill.LISTENING] },
    },
    _count: { _all: true },
  });

  const activeJobs = await prisma.generationJob.groupBy({
    by: ['skill', 'type', 'band'],
    where: {
      status: { in: [JobStatus.QUEUED, JobStatus.GENERATING, JobStatus.VALIDATING] },
    },
    _count: { _all: true },
  });

  const countMap = new Map<string, number>();
  for (const r of existingCounts) {
    countMap.set(`${r.skill}:${r.type}:${r.band}`, r._count._all);
  }
  for (const j of activeJobs) {
    const k = `${j.skill}:${j.type}:${j.band}`;
    countMap.set(k, (countMap.get(k) ?? 0) + j._count._all);
  }

  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const queue = new Queue('content-generation', { connection });

  const topics = INTEREST_TOPICS.map((t) => t.labelEn);
  let enqueued = 0;

  const combinations: Array<{ skill: 'READING' | 'LISTENING'; type: string; band: number }> = [];
  for (const band of BAND_BUCKETS) {
    for (const type of READING_TYPES) {
      combinations.push({ skill: 'READING', type, band });
    }
    for (const type of LISTENING_TYPES) {
      combinations.push({ skill: 'LISTENING', type, band });
    }
  }

  for (const combo of combinations) {
    if (enqueued >= maxEnqueuePerRun) break;
    const key = `${combo.skill}:${combo.type}:${combo.band}`;
    const current = countMap.get(key) ?? 0;
    const deficit = Math.max(0, minPool - current);
    const toCreate = Math.min(deficit, maxEnqueuePerRun - enqueued);

    for (let i = 0; i < toCreate; i++) {
      const topic = topics[(enqueued + i) % topics.length]!;
      const jobRecord = await prisma.generationJob.create({
        data: {
          skill: combo.skill as Skill,
          type: combo.type,
          band: combo.band,
          topic,
          priority: 1,
          status: JobStatus.QUEUED,
          logs: [],
        },
      });

      await queue.add(
        'generate-content',
        {
          jobId: jobRecord.id,
          skill: combo.skill,
          type: combo.type,
          band: combo.band,
          topic,
          priority: 1,
        },
        {
          priority: 5,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
        }
      );

      enqueued += 1;
    }
  }

  console.log(`[cron:pool-fill] Navbatga qo‘shilgan vazifalar soni: ${enqueued}`);
  await queue.close();
  await connection.quit();
}
