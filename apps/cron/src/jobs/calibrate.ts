import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import {
  ContentStatus,
  JobStatus,
  ReportStatus,
  Skill,
  prisma,
} from '@ielts/db';
import {
  estimatedBandsSchema,
  evaluateCalibration,
  type AttemptSample,
} from '@ielts/shared';

export async function runCalibrateCron(): Promise<void> {
  const items = await prisma.contentItem.findMany({
    where: {
      status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] },
    },
    include: {
      attempts: {
        include: {
          user: { select: { estimatedBands: true } },
        },
        take: 250,
        orderBy: { createdAt: 'desc' },
      },
      reports: {
        where: { status: ReportStatus.OPEN },
        select: { id: true },
      },
    },
  });

  const redisUrl = process.env.REDIS_URL;
  const connection = redisUrl
    ? new Redis(redisUrl, { maxRetriesPerRequest: null })
    : null;
  const queue = connection
    ? new Queue('content-generation', { connection })
    : null;

  let promoted = 0;
  let retired = 0;
  let rebanded = 0;

  for (const item of items) {
    const samples: AttemptSample[] = item.attempts.map((a) => {
      const parsed = estimatedBandsSchema.safeParse(a.user.estimatedBands);
      const overall = parsed.success ? (parsed.data.overall ?? 5.5) : 5.5;
      return {
        scoreRatio: a.scoreMax > 0 ? a.scoreRaw / a.scoreMax : 0,
        timeSec: a.timeSec,
        userOverallBand: overall,
      };
    });

    const evalRes = evaluateCalibration({
      currentBand: item.band,
      currentStatus: item.status,
      openReportsCount: item.reports.length,
      samples,
    });

    await prisma.itemStat.upsert({
      where: { contentItemId: item.id },
      update: {
        attemptsCount: evalRes.attemptsCount,
        correctCount: evalRes.correctCount,
        correctRate: evalRes.correctRate,
        avgTimeSec: evalRes.avgTimeSec,
        discrimination: evalRes.discrimination,
        calibratedBand: evalRes.nextBand,
        lastCalibratedAt: new Date(),
      },
      create: {
        contentItemId: item.id,
        attemptsCount: evalRes.attemptsCount,
        correctCount: evalRes.correctCount,
        correctRate: evalRes.correctRate,
        avgTimeSec: evalRes.avgTimeSec,
        discrimination: evalRes.discrimination,
        calibratedBand: evalRes.nextBand,
        lastCalibratedAt: new Date(),
      },
    });

    if (evalRes.nextBand !== item.band) rebanded += 1;
    if (evalRes.nextStatus === 'ACTIVE' && item.status !== ContentStatus.ACTIVE) {
      promoted += 1;
    }
    if (evalRes.nextStatus === 'RETIRED' && item.status !== ContentStatus.RETIRED) {
      retired += 1;
    }

    if (evalRes.nextBand !== item.band || evalRes.nextStatus !== item.status) {
      await prisma.contentItem.update({
        where: { id: item.id },
        data: {
          band: evalRes.nextBand,
          status: evalRes.nextStatus as ContentStatus,
        },
      });
    }

    if (
      evalRes.shouldRevalidate &&
      (item.skill === Skill.READING || item.skill === Skill.LISTENING)
    ) {
      const jobRecord = await prisma.generationJob.create({
        data: {
          skill: item.skill,
          type: item.type,
          band: item.band,
          topic: item.topic,
          priority: 8,
          status: JobStatus.QUEUED,
          logs: [{ ts: new Date().toISOString(), step: 'CALIBRATION_REPLACE', detail: evalRes.reason }],
        },
      });

      if (queue) {
        await queue.add(
          'generate-content',
          {
            jobId: jobRecord.id,
            skill: item.skill,
            type: item.type,
            band: item.band,
            topic: item.topic,
            priority: 8,
          },
          { priority: 10, attempts: 3, backoff: { type: 'exponential', delay: 5000 } }
        );
      }
    }
  }

  console.log(
    `[cron:calibrate] Tekshirildi=${items.length}, ACTIVE=${promoted}, RETIRED=${retired}, Rebanded=${rebanded}`
  );

  if (queue) await queue.close();
  if (connection) await connection.quit();
}
