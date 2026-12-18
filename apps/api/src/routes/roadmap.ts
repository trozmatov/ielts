import type { FastifyInstance } from 'fastify';
import {
  ContentStatus,
  RoadmapItemStatus,
  RoadmapPhase,
  Skill,
  prisma,
  type Prisma,
} from '@ielts/db';
import {
  INTEREST_TOPICS,
  buildRoadmapItemsPlan,
  calculateOverallBand,
  computeSkillWeights,
  estimatedBandsSchema,
  miniTestCompleteSchema,
} from '@ielts/shared';
import { enqueueContentGenerationJob } from '../lib/queue.js';
import { getSignedAudioUrl } from '../lib/storage.js';
import { authenticate } from '../plugins/auth.js';

export async function roadmapRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/roadmap/current',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;

      const roadmap = await prisma.roadmap.findFirst({
        where: { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            orderBy: [
              { weekNumber: 'asc' },
              { dayNumber: 'asc' },
              { orderIndex: 'asc' },
            ],
          },
        },
      });

      if (!roadmap) {
        return reply.send({ roadmap: null });
      }

      return reply.send({ roadmap });
    }
  );

  app.post(
    '/api/roadmap/items/:itemId/start',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { itemId } = request.params as { itemId: string };
      const userId = request.authUser!.sub;

      const item = await prisma.roadmapItem.findFirst({
        where: {
          id: itemId,
          roadmap: { userId, isActive: true },
        },
        include: { roadmap: true },
      });

      if (!item) {
        return reply.status(404).send({
          error: 'ROADMAP_ITEM_NOT_FOUND',
          message: 'Roadmap tuguni topilmadi',
        });
      }

      if (item.contentItemId) {
        const existingContent = await prisma.contentItem.findUnique({
          where: { id: item.contentItemId },
        });
        if (existingContent) {
          const audioUrl = existingContent.audioKey
            ? await getSignedAudioUrl(existingContent.audioKey)
            : null;
          return reply.send({
            roadmapItem: item,
            contentItem: { ...existingContent, audioUrl },
            triggeredGenerationJobId: null,
          });
        }
      }

      const seenRows = await prisma.userSeenItem.findMany({
        where: { userId },
        select: { contentItemId: true },
      });
      const seenIds = seenRows.map((s) => s.contentItemId);

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      const parsedBands = estimatedBandsSchema.safeParse(user.estimatedBands);
      const targetBandForSkill = parsedBands.success
        ? (parsedBands.data[
            item.skill.toLowerCase() as 'listening' | 'reading' | 'writing' | 'speaking'
          ] ?? user.targetBand)
        : user.targetBand;

      let content = await prisma.contentItem.findFirst({
        where: {
          skill: item.skill,
          type: item.exerciseType,
          status: { in: [ContentStatus.ACTIVE, ContentStatus.BETA] },
          ...(seenIds.length > 0 ? { id: { notIn: seenIds } } : {}),
        },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      });

      let triggeredGenerationJobId: string | null = null;
      if (!content && (item.skill === Skill.READING || item.skill === Skill.LISTENING)) {
        const topic =
          user.interests[0] ?? INTEREST_TOPICS[0]?.labelEn ?? 'Environment';
        const enq = await enqueueContentGenerationJob({
          skill: item.skill,
          type: item.exerciseType,
          band: targetBandForSkill,
          topic,
          priority: 10,
        }).catch(() => null);
        triggeredGenerationJobId = enq?.jobId ?? null;

        content = await prisma.contentItem.findFirst({
          where: {
            skill: item.skill,
            status: { in: [ContentStatus.ACTIVE, ContentStatus.BETA] },
            ...(seenIds.length > 0 ? { id: { notIn: seenIds } } : {}),
          },
          orderBy: [{ createdAt: 'desc' }],
        });
      }

      if (content) {
        await prisma.roadmapItem.update({
          where: { id: item.id },
          data: { contentItemId: content.id },
        });
      }

      const audioUrl = content?.audioKey
        ? await getSignedAudioUrl(content.audioKey)
        : null;

      return reply.send({
        roadmapItem: item,
        contentItem: content ? { ...content, audioUrl } : null,
        triggeredGenerationJobId,
      });
    }
  );

  // Har 2 haftalik mini-test yakunlanganda roadmap qolgan haftalarini qayta moslash
  app.post(
    '/api/roadmap/mini-test/:itemId/complete',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { itemId } = request.params as { itemId: string };
      const body = miniTestCompleteSchema.parse(request.body);
      const userId = request.authUser!.sub;

      const miniTestItem = await prisma.roadmapItem.findFirst({
        where: {
          id: itemId,
          isMiniTest: true,
          roadmap: { userId, isActive: true },
        },
        include: { roadmap: true },
      });

      if (!miniTestItem) {
        return reply.status(404).send({
          error: 'MINI_TEST_NOT_FOUND',
          message: 'Mini-test tuguni topilmadi',
        });
      }

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      const prevBands = estimatedBandsSchema.parse(
        user.estimatedBands ?? {
          listening: 5.5,
          reading: 5.5,
          writing: 5.5,
          speaking: 5.5,
          overall: 5.5,
        }
      );

      const updatedBands = {
        listening: body.skillScores.LISTENING ?? prevBands.listening ?? 5.5,
        reading: body.skillScores.READING ?? prevBands.reading ?? 5.5,
        writing: body.skillScores.WRITING ?? prevBands.writing ?? 5.5,
        speaking: body.skillScores.SPEAKING ?? prevBands.speaking ?? 5.5,
      };
      const overall = calculateOverallBand(updatedBands);

      await prisma.user.update({
        where: { id: userId },
        data: {
          estimatedBands: { ...updatedBands, overall },
        },
      });

      await prisma.roadmapItem.update({
        where: { id: miniTestItem.id },
        data: {
          status: RoadmapItemStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      const newWeights = computeSkillWeights({
        LISTENING: updatedBands.listening,
        READING: updatedBands.reading,
        WRITING: updatedBands.writing,
        SPEAKING: updatedBands.speaking,
      });

      const nextWeek = miniTestItem.weekNumber + 1;
      if (nextWeek <= miniTestItem.roadmap.totalWeeks) {
        await prisma.roadmapItem.deleteMany({
          where: {
            roadmapId: miniTestItem.roadmapId,
            weekNumber: { gte: nextWeek },
            status: RoadmapItemStatus.LOCKED,
          },
        });

        const adaptedPlan = buildRoadmapItemsPlan({
          totalWeeks: miniTestItem.roadmap.totalWeeks,
          dailyMinutes: miniTestItem.roadmap.dailyMinutes,
          skillWeights: newWeights,
          startingWeek: nextWeek,
          markFirstCurrent: true,
        });

        await prisma.roadmapItem.createMany({
          data: adaptedPlan.map((it) => ({
            roadmapId: miniTestItem.roadmapId,
            weekNumber: it.weekNumber,
            dayNumber: it.dayNumber,
            orderIndex: it.orderIndex,
            phase: it.phase as RoadmapPhase,
            skill: it.skill as Skill,
            exerciseType: it.exerciseType,
            isMiniTest: it.isMiniTest,
            isVocabReview: it.isVocabReview,
            status: it.status as RoadmapItemStatus,
          })),
        });
      }

      const updatedRoadmap = await prisma.roadmap.update({
        where: { id: miniTestItem.roadmapId },
        data: {
          skillWeights: newWeights as Prisma.InputJsonValue,
          lastAdaptedAt: new Date(),
        },
        include: {
          items: {
            orderBy: [
              { weekNumber: 'asc' },
              { dayNumber: 'asc' },
              { orderIndex: 'asc' },
            ],
          },
        },
      });

      return reply.send({
        adapted: true,
        estimatedBands: { ...updatedBands, overall },
        roadmap: updatedRoadmap,
      });
    }
  );
}
