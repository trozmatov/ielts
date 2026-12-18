import type { FastifyInstance } from 'fastify';
import { prisma } from '@ielts/db';
import { calculateSm2Next, vocabReviewQualitySchema } from '@ielts/shared';
import { z } from 'zod';
import { getSignedAudioUrl } from '../lib/storage.js';
import { authenticate } from '../plugins/auth.js';

const dueQuerySchema = z.object({
  topic: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(30).default(15),
});

export async function vocabRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/vocab/due',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const query = dueQuerySchema.parse(request.query);
      const userId = request.authUser!.sub;
      const now = new Date();

      const cards = await prisma.vocabCard.findMany({
        where: {
          ...(query.topic && query.topic !== 'ALL' ? { topic: query.topic } : {}),
          OR: [
            { progress: { none: { userId } } },
            {
              progress: {
                some: {
                  userId,
                  nextReviewAt: { lte: now },
                },
              },
            },
          ],
        },
        include: {
          progress: {
            where: { userId },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
        take: query.limit,
      });

      const formatted = await Promise.all(
        cards.map(async (c) => ({
          id: c.id,
          word: c.word,
          ipa: c.ipa,
          partOfSpeech: c.partOfSpeech,
          topic: c.topic,
          cefr: c.cefr,
          definitionEn: c.definitionEn,
          translationUz: c.translationUz,
          exampleEn: c.exampleEn,
          collocations: c.collocations,
          audioUrl: c.audioKey
            ? await getSignedAudioUrl(c.audioKey).catch(() => null)
            : null,
          progress: c.progress[0]
            ? {
                easeFactor: c.progress[0].easeFactor,
                intervalDays: c.progress[0].intervalDays,
                repetitions: c.progress[0].repetitions,
                nextReviewAt: c.progress[0].nextReviewAt.toISOString(),
              }
            : null,
        }))
      );

      return reply.send({ cards: formatted });
    }
  );

  app.get(
    '/api/vocab/topics',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;
      const [totals, learned] = await Promise.all([
        prisma.vocabCard.groupBy({
          by: ['topic'],
          _count: { _all: true },
        }),
        prisma.userVocabProgress.count({
          where: { userId, repetitions: { gte: 1 } },
        }),
      ]);

      return reply.send({
        topics: totals.map((t) => ({ topic: t.topic, count: t._count._all })),
        learnedCount: learned,
      });
    }
  );

  app.post(
    '/api/vocab/:cardId/review',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { cardId } = request.params as { cardId: string };
      const body = vocabReviewQualitySchema.parse(request.body);
      const userId = request.authUser!.sub;

      const card = await prisma.vocabCard.findUnique({ where: { id: cardId } });
      if (!card) {
        return reply.status(404).send({
          error: 'CARD_NOT_FOUND',
          message: 'Lug‘at kartochkasi topilmadi',
        });
      }

      const existing = await prisma.userVocabProgress.findUnique({
        where: { userId_vocabCardId: { userId, vocabCardId: cardId } },
      });

      const nextState = calculateSm2Next(
        existing ?? { easeFactor: 2.5, intervalDays: 0, repetitions: 0 },
        body.quality
      );

      const saved = await prisma.userVocabProgress.upsert({
        where: { userId_vocabCardId: { userId, vocabCardId: cardId } },
        update: {
          easeFactor: nextState.easeFactor,
          intervalDays: nextState.intervalDays,
          repetitions: nextState.repetitions,
          nextReviewAt: nextState.nextReviewAt,
          lastReviewedAt: new Date(),
        },
        create: {
          userId,
          vocabCardId: cardId,
          easeFactor: nextState.easeFactor,
          intervalDays: nextState.intervalDays,
          repetitions: nextState.repetitions,
          nextReviewAt: nextState.nextReviewAt,
          lastReviewedAt: new Date(),
        },
      });

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        const nextXp = user.xp + 5;
        await prisma.user.update({
          where: { id: userId },
          data: { xp: nextXp, level: Math.floor(nextXp / 100) + 1 },
        });
      }

      return reply.send({
        progress: {
          easeFactor: saved.easeFactor,
          intervalDays: saved.intervalDays,
          repetitions: saved.repetitions,
          nextReviewAt: saved.nextReviewAt.toISOString(),
        },
        xpEarned: 5,
      });
    }
  );
}
