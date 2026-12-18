import { Queue } from 'bullmq';
import type { FastifyInstance } from 'fastify';
import { ContentStatus, ReportStatus, Skill, prisma, type Prisma } from '@ielts/db';
import { roundToIeltsBand } from '@ielts/shared';
import { z } from 'zod';
import { getRedis } from '../lib/redis.js';
import { requireAdmin } from '../plugins/auth.js';

const updateContentSchema = z.object({
  status: z.enum(['BETA', 'ACTIVE', 'RETIRED']).optional(),
  band: z.number().min(4).max(8.5).optional(),
  topic: z.string().min(2).max(60).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const importRowSchema = z.object({
  skill: z.enum(['LISTENING', 'READING', 'WRITING', 'SPEAKING']),
  type: z.string().min(1),
  band: z.coerce.number().min(4).max(8.5),
  topic: z.string().min(2).max(60),
  cefr: z.string().default('B2'),
  payload: z.record(z.string(), z.unknown()),
});

const importBodySchema = z.object({
  format: z.enum(['json', 'csv']).default('json'),
  items: z.array(z.unknown()).optional(),
  csvText: z.string().optional(),
});

const manualGradeSchema = z.object({
  band: z.number().min(0).max(9),
});

function parseCsvRows(csvText: string): Array<Record<string, unknown>> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0]!.split(',').map((h) => h.trim());
  const rows: Array<Record<string, unknown>> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(',').map((c) => c.trim());
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    if (typeof obj.payload === 'string') {
      try {
        obj.payload = JSON.parse(obj.payload);
      } catch {
        obj.payload = { title: String(obj.payload), type: String(obj.type ?? 'tfng') };
      }
    } else {
      obj.payload = {
        type: String(obj.type ?? 'tfng'),
        title: String(obj.title ?? `${obj.topic ?? 'Academic'} Item`),
        passage: String(obj.passage ?? ''),
      };
    }
    rows.push(obj);
  }
  return rows;
}

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/admin/overview',
    { preHandler: [requireAdmin] },
    async (_request, reply) => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

      const [poolMatrix, recentJobs, topReports, costRows] = await Promise.all([
        prisma.contentItem.groupBy({
          by: ['skill', 'type', 'band', 'status'],
          _count: { _all: true },
        }),
        prisma.generationJob.findMany({
          where: { createdAt: { gte: sevenDaysAgo } },
          select: { status: true, createdAt: true },
        }),
        prisma.contentReport.groupBy({
          by: ['contentItemId'],
          where: { status: ReportStatus.OPEN },
          _count: { _all: true },
          orderBy: { _count: { contentItemId: 'desc' } },
          take: 10,
        }),
        prisma.costLog.findMany({
          where: { date: { gte: sevenDaysAgo } },
          select: { date: true, costUsd: true, service: true },
          orderBy: { date: 'asc' },
        }),
      ]);

      const reportedIds = topReports.map((r) => r.contentItemId);
      const reportedItems = reportedIds.length
        ? await prisma.contentItem.findMany({
            where: { id: { in: reportedIds } },
            select: { id: true, skill: true, type: true, band: true, topic: true, status: true },
          })
        : [];
      const itemMap = new Map(reportedItems.map((i) => [i.id, i]));

      const topReported = topReports.map((r) => ({
        contentItemId: r.contentItemId,
        openReports: r._count._all,
        item: itemMap.get(r.contentItemId) ?? null,
      }));

      // Kunlik xarajatlar
      const dailyCostMap = new Map<string, number>();
      for (const row of costRows) {
        const day = row.date.toISOString().slice(0, 10);
        dailyCostMap.set(day, Number(((dailyCostMap.get(day) ?? 0) + Number(row.costUsd)).toFixed(4)));
      }

      // Kunlik yaratilgan/rad etilgan joblar
      const dailyJobsMap = new Map<string, { created: number; rejected: number }>();
      for (const j of recentJobs) {
        const day = j.createdAt.toISOString().slice(0, 10);
        const cur = dailyJobsMap.get(day) ?? { created: 0, rejected: 0 };
        if (j.status === 'REJECTED') cur.rejected += 1;
        else cur.created += 1;
        dailyJobsMap.set(day, cur);
      }

      // BullMQ navbat holati
      const queues: Record<string, Record<string, number>> = {
        'content-generation': { waiting: 0, active: 0, completed: 0, failed: 0 },
        'tts-media': { waiting: 0, active: 0, completed: 0, failed: 0 },
        'ai-grading': { waiting: 0, active: 0, completed: 0, failed: 0 },
      };

      const redis = getRedis();
      if (redis) {
        for (const name of Object.keys(queues)) {
          try {
            const q = new Queue(name, {
              connection: redis.duplicate({ maxRetriesPerRequest: null }),
            });
            queues[name] = await q.getJobCounts('waiting', 'active', 'completed', 'failed');
            await q.close();
          } catch {
            // keep defaults
          }
        }
      }

      return reply.send({
        poolMatrix,
        topReported,
        dailyCosts: Array.from(dailyCostMap.entries()).map(([date, costUsd]) => ({
          date,
          costUsd,
        })),
        dailyJobs: Array.from(dailyJobsMap.entries()).map(([date, counts]) => ({
          date,
          ...counts,
        })),
        queues,
      });
    }
  );

  // Har kuni tasodifiy ~5% mashqlarni ko'rib chiqish uchun olish
  app.get(
    '/api/admin/daily-sample',
    { preHandler: [requireAdmin] },
    async (_request, reply) => {
      const total = await prisma.contentItem.count({
        where: { status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] } },
      });

      const sampleSize = Math.max(1, Math.min(25, Math.ceil(total * 0.05)));
      const skip = total > sampleSize ? Math.floor(Math.random() * (total - sampleSize)) : 0;

      const items = await prisma.contentItem.findMany({
        where: { status: { in: [ContentStatus.BETA, ContentStatus.ACTIVE] } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: sampleSize,
        include: { itemStat: true },
      });

      return reply.send({ totalActiveOrBeta: total, sampleSize: items.length, items });
    }
  );

  app.patch(
    '/api/admin/content/:id',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateContentSchema.parse(request.body);

      const updated = await prisma.contentItem.update({
        where: { id },
        data: {
          ...(body.status ? { status: body.status as ContentStatus } : {}),
          ...(body.band !== undefined ? { band: body.band } : {}),
          ...(body.topic ? { topic: body.topic } : {}),
          ...(body.payload ? { payload: body.payload as Prisma.InputJsonValue } : {}),
          version: { increment: 1 },
        },
      });

      return reply.send({ item: updated });
    }
  );

  app.delete(
    '/api/admin/content/:id',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const retired = await prisma.contentItem.update({
        where: { id },
        data: { status: ContentStatus.RETIRED },
      });
      return reply.send({ item: retired });
    }
  );

  // JSON / CSV ommaviy import
  app.post(
    '/api/admin/content/import',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const body = importBodySchema.parse(request.body);
      const rawItems =
        body.format === 'csv' && body.csvText
          ? parseCsvRows(body.csvText)
          : (body.items ?? []);

      let imported = 0;
      const errors: string[] = [];

      for (let idx = 0; idx < rawItems.length; idx++) {
        const parsed = importRowSchema.safeParse(rawItems[idx]);
        if (!parsed.success) {
          errors.push(`Qator ${idx + 1}: ${parsed.error.issues[0]?.message ?? 'Noto‘g‘ri format'}`);
          continue;
        }

        await prisma.contentItem.create({
          data: {
            skill: parsed.data.skill as Skill,
            type: parsed.data.type,
            band: parsed.data.band,
            topic: parsed.data.topic,
            cefr: parsed.data.cefr,
            status: ContentStatus.BETA,
            payload: parsed.data.payload as Prisma.InputJsonValue,
            itemStat: { create: {} },
          },
        });
        imported += 1;
      }

      return reply.status(201).send({
        imported,
        failed: errors.length,
        errors: errors.slice(0, 20),
      });
    }
  );

  app.get(
    '/api/admin/students',
    { preHandler: [requireAdmin] },
    async (_request, reply) => {
      const students = await prisma.user.findMany({
        where: { role: 'STUDENT' },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          email: true,
          name: true,
          targetBand: true,
          dailyMinutes: true,
          estimatedBands: true,
          xp: true,
          level: true,
          createdAt: true,
          streak: { select: { currentStreak: true } },
          _count: { select: { attempts: true } },
        },
      });

      return reply.send({ students });
    }
  );

  app.get(
    '/api/admin/submissions',
    { preHandler: [requireAdmin] },
    async (_request, reply) => {
      const [writing, speaking] = await Promise.all([
        prisma.writingSubmission.findMany({
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: { user: { select: { name: true, email: true } } },
        }),
        prisma.speakingSubmission.findMany({
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: { user: { select: { name: true, email: true } } },
        }),
      ]);

      return reply.send({ writing, speaking });
    }
  );

  app.patch(
    '/api/admin/submissions/:kind/:id/grade',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const { kind, id } = request.params as { kind: 'writing' | 'speaking'; id: string };
      const body = manualGradeSchema.parse(request.body);
      const rounded = roundToIeltsBand(body.band);

      if (kind === 'writing') {
        const updated = await prisma.writingSubmission.update({
          where: { id },
          data: { adminOverrideBand: rounded },
        });
        return reply.send({ submission: updated });
      }

      const updated = await prisma.speakingSubmission.update({
        where: { id },
        data: { adminOverrideBand: rounded },
      });
      return reply.send({ submission: updated });
    }
  );
}
