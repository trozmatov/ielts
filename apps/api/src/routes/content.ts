import { readFile } from 'node:fs/promises';
import type { FastifyInstance } from 'fastify';
import { ContentStatus, ReportStatus, Skill, prisma } from '@ielts/db';
import { INTEREST_TOPICS, reportContentSchema } from '@ielts/shared';
import { z } from 'zod';
import { enqueueContentGenerationJob } from '../lib/queue.js';
import { getSignedAudioUrl, resolveLocalAudioPath } from '../lib/storage.js';
import { authenticate, requireAdmin } from '../plugins/auth.js';

const nextContentQuerySchema = z.object({
  skill: z.enum(['READING', 'LISTENING']),
  type: z.string().min(1).optional(),
  band: z.coerce.number().min(4).max(8.5).optional(),
  topic: z.string().optional(),
});

const manualGenerateSchema = z.object({
  skill: z.enum(['READING', 'LISTENING']),
  type: z.string().min(1),
  band: z.number().min(4).max(8.5),
  topic: z.string().min(2).max(80),
});

export async function contentRoutes(app: FastifyInstance): Promise<void> {
  // O'quvchi uchun ko'rmagan mos mashqni pool'dan berish
  app.get(
    '/api/content/next',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const query = nextContentQuerySchema.parse(request.query);
      const userId = request.authUser!.sub;

      const seenRows = await prisma.userSeenItem.findMany({
        where: { userId },
        select: { contentItemId: true },
      });
      const seenIds = seenRows.map((r) => r.contentItemId);

      const baseWhere = {
        skill: query.skill as Skill,
        status: { in: [ContentStatus.ACTIVE, ContentStatus.BETA] },
        ...(seenIds.length > 0 ? { id: { notIn: seenIds } } : {}),
      };

      // 1) Aniq mos (skill + type + band yaqinligi)
      let item = await prisma.contentItem.findFirst({
        where: {
          ...baseWhere,
          ...(query.type ? { type: query.type } : {}),
          ...(query.band
            ? { band: { gte: query.band - 0.5, lte: query.band + 0.5 } }
            : {}),
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      });

      let triggeredGenerationJobId: string | null = null;

      // Pool'da aniq mos mashq topilmasa, real vaqtda navbatga yuqori ustuvorlikli vazifa qo'shamiz
      if (!item) {
        const fallbackTopic =
          query.topic ?? INTEREST_TOPICS[0]?.labelEn ?? 'Environment';
        const enq = await enqueueContentGenerationJob({
          skill: query.skill,
          type: query.type ?? (query.skill === 'READING' ? 'tfng' : 'form_completion'),
          band: query.band ?? 6.5,
          topic: fallbackTopic,
          priority: 10,
        }).catch(() => null);
        triggeredGenerationJobId = enq?.jobId ?? null;

        // Shu orada ko'nikma bo'yicha istalgan boshqa ko'rilmagan mashqni beramiz
        item = await prisma.contentItem.findFirst({
          where: baseWhere,
          orderBy: [{ createdAt: 'desc' }],
        });
      }

      if (!item) {
        return reply.status(404).send({
          error: 'POOL_EMPTY',
          message:
            'Hozircha mos mashq yaratilmoqda. Bir necha soniyadan so‘ng qayta urinib ko‘ring.',
          generationJobId: triggeredGenerationJobId,
        });
      }

      const audioUrl = item.audioKey
        ? await getSignedAudioUrl(item.audioKey)
        : null;

      return reply.send({
        item: {
          id: item.id,
          skill: item.skill,
          type: item.type,
          band: item.band,
          topic: item.topic,
          cefr: item.cefr,
          status: item.status,
          payload: item.payload,
          audioUrl,
        },
        triggeredGenerationJobId,
      });
    }
  );

  // Listening audio uchun yangi imzolangan URL
  app.get(
    '/api/content/:id/audio-url',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const item = await prisma.contentItem.findUnique({
        where: { id },
        select: { id: true, audioKey: true },
      });

      if (!item || !item.audioKey) {
        return reply.status(404).send({
          error: 'AUDIO_NOT_FOUND',
          message: 'Ushbu mashq uchun audio topilmadi',
        });
      }

      const url = await getSignedAudioUrl(item.audioKey);
      return reply.send({ url });
    }
  );

  // Lokal dev storage audio uzatish (S3 ulanmagan muhit uchun)
  app.get('/api/content/local-audio/:folder/:file', async (request, reply) => {
    const { folder, file } = request.params as { folder: string; file: string };
    const resolved = resolveLocalAudioPath(folder, file);
    if (!resolved) {
      return reply.status(400).send({ error: 'INVALID_PATH' });
    }

    try {
      const data = await readFile(resolved);
      const mime = resolved.endsWith('.mp3')
        ? 'audio/mpeg'
        : resolved.endsWith('.webm')
          ? 'audio/webm'
          : 'audio/wav';
      return reply.type(mime).send(data);
    } catch {
      return reply.status(404).send({ error: 'AUDIO_FILE_NOT_FOUND' });
    }
  });

  // Pool to'liqligi statistikasi
  app.get(
    '/api/content/pool-summary',
    { preHandler: [authenticate] },
    async (_request, reply) => {
      const [buckets, recentJobs] = await Promise.all([
        prisma.contentItem.groupBy({
          by: ['skill', 'type', 'band', 'status'],
          _count: { _all: true },
        }),
        prisma.generationJob.findMany({
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            skill: true,
            type: true,
            band: true,
            topic: true,
            status: true,
            attempts: true,
            costUsd: true,
            createdAt: true,
          },
        }),
      ]);

      return reply.send({ buckets, recentJobs });
    }
  );

  // Admin: Qo'lda "AI bilan yaratish"
  app.post(
    '/api/content/generate',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const input = manualGenerateSchema.parse(request.body);
      const result = await enqueueContentGenerationJob({
        ...input,
        priority: 10,
      });
      return reply.status(202).send(result);
    }
  );

  // "Xato bor" shikoyati (3 tadan keyin avtomatik yashirish va qayta tekshirish)
  app.post(
    '/api/content/:id/report',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = reportContentSchema.parse({
        ...(request.body as Record<string, unknown>),
        contentItemId: id,
      });

      const item = await prisma.contentItem.findUnique({ where: { id } });
      if (!item) {
        return reply.status(404).send({
          error: 'CONTENT_NOT_FOUND',
          message: 'Mashq topilmadi',
        });
      }

      const report = await prisma.contentReport.create({
        data: {
          contentItemId: id,
          userId: request.authUser!.sub,
          reason: body.reason,
          comment: body.comment ?? null,
        },
      });

      const openCount = await prisma.contentReport.count({
        where: { contentItemId: id, status: ReportStatus.OPEN },
      });

      let autoHidden = false;
      if (openCount >= 3 && item.status !== ContentStatus.RETIRED) {
        await prisma.contentItem.update({
          where: { id },
          data: { status: ContentStatus.RETIRED },
        });
        autoHidden = true;

        if (item.skill === Skill.READING || item.skill === Skill.LISTENING) {
          await enqueueContentGenerationJob({
            skill: item.skill,
            type: item.type,
            band: item.band,
            topic: item.topic,
            priority: 8,
          }).catch(() => undefined);
        }
      }

      return reply.status(201).send({
        reportId: report.id,
        openReportsCount: openCount,
        autoHidden,
      });
    }
  );
}
