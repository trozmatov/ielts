import { pathToFileURL } from 'node:url';
import { prisma, ContentStatus, Skill } from '@ielts/db';
import {
  INTEREST_TOPICS,
  LISTENING_TYPES,
  READING_TYPES,
} from '@ielts/shared';
import { runContentPipeline } from '../engine/pipeline.js';

export interface BootstrapTarget {
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
}

const BAND_LADDER = [4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0] as const;

/**
 * Reading (50 ta) va Listening (50 ta) uchun barcha turlar, band 4.5–8.0
 * va mavzular bo'ylab muvozanatli boshlang'ich ro'yxat tuzadi.
 */
export function buildBootstrapPlan(): BootstrapTarget[] {
  const plan: BootstrapTarget[] = [];
  const topics = INTEREST_TOPICS.map((t) => t.labelEn);

  // 50 Reading items across 6 types
  for (let i = 0; i < 50; i++) {
    const type = READING_TYPES[i % READING_TYPES.length]!;
    const band = BAND_LADDER[i % BAND_LADDER.length]!;
    const topic = topics[i % topics.length]!;
    plan.push({ skill: 'READING', type, band, topic });
  }

  // 50 Listening items across 4 types
  for (let i = 0; i < 50; i++) {
    const type = LISTENING_TYPES[i % LISTENING_TYPES.length]!;
    const band = BAND_LADDER[(i + 2) % BAND_LADDER.length]!;
    const topic = topics[(i + 3) % topics.length]!;
    plan.push({ skill: 'LISTENING', type, band, topic });
  }

  return plan;
}

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const plan = buildBootstrapPlan();

  const readingCount = plan.filter((p) => p.skill === 'READING').length;
  const listeningCount = plan.filter((p) => p.skill === 'LISTENING').length;

  console.log(
    `Bootstrap reja: Reading=${readingCount}, Listening=${listeningCount}, Jami=${plan.length}`
  );

  if (isDryRun) {
    const summary: Record<string, number> = {};
    for (const item of plan) {
      const key = `${item.skill}:${item.type}`;
      summary[key] = (summary[key] ?? 0) + 1;
    }
    console.table(summary);
    return;
  }

  const existingCounts = await prisma.contentItem.groupBy({
    by: ['skill', 'type', 'band'],
    where: {
      status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] },
    },
    _count: { _all: true },
  });

  const existingMap = new Map<string, number>();
  for (const row of existingCounts) {
    existingMap.set(`${row.skill}:${row.type}:${row.band}`, row._count._all);
  }

  const pendingTargets: BootstrapTarget[] = [];
  const usedCounts = new Map(existingMap);

  for (const target of plan) {
    const key = `${target.skill}:${target.type}:${target.band}`;
    const current = usedCounts.get(key) ?? 0;
    if (current > 0) {
      usedCounts.set(key, current - 1);
      continue;
    }
    pendingTargets.push(target);
  }

  console.log(`Bazaga yaratiladigan yangi mashqlar soni: ${pendingTargets.length}`);

  let successCount = 0;
  let rejectedCount = 0;
  const concurrency = 2;

  for (let i = 0; i < pendingTargets.length; i += concurrency) {
    const batch = pendingTargets.slice(i, i + concurrency);
    const results = await Promise.all(
      batch.map((item) =>
        runContentPipeline({
          skill: item.skill as 'READING' | 'LISTENING',
          type: item.type,
          band: item.band,
          topic: item.topic,
          priority: 5,
        }).catch((err) => ({
          jobId: 'error',
          status: 'REJECTED' as const,
          attemptsUsed: 0,
          totalCostUsd: 0,
          reason: err instanceof Error ? err.message : String(err),
        }))
      )
    );

    for (const res of results) {
      if (res.status === 'BETA') successCount += 1;
      else {
        rejectedCount += 1;
        console.warn(`[bootstrap] Rad etildi: ${res.reason}`);
      }
    }
    console.log(
      `Jarayon: ${Math.min(i + concurrency, pendingTargets.length)}/${pendingTargets.length} (Tayyor: ${successCount}, Rad: ${rejectedCount})`
    );
  }

  const totalDb = await prisma.contentItem.count({
    where: {
      skill: { in: [Skill.READING, Skill.LISTENING] },
      status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] },
    },
  });

  console.log(`Bootstrap yakunlandi. Pool jami Reading+Listening: ${totalDb}`);
  await prisma.$disconnect();
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  main().catch(async (err) => {
    console.error('Bootstrap xatoligi:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
}
