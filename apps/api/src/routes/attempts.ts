import type { FastifyInstance } from 'fastify';
import { RoadmapItemStatus, Skill, prisma, type Prisma } from '@ielts/db';
import { rawScoreToBand, submitAttemptSchema } from '@ielts/shared';
import { authenticate } from '../plugins/auth.js';

function isSameUtcDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function isYesterdayUtc(prev: Date, now: Date): boolean {
  const y = new Date(now);
  y.setUTCDate(now.getUTCDate() - 1);
  return isSameUtcDay(prev, y);
}

export async function attemptsRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/api/attempts',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const body = submitAttemptSchema.parse(request.body);
      const userId = request.authUser!.sub;

      if (body.clientAttemptId) {
        const existing = await prisma.attempt.findUnique({
          where: { clientAttemptId: body.clientAttemptId },
        });
        if (existing) {
          return reply.send({ attempt: existing, deduplicated: true });
        }
      }

      const estimatedBand = rawScoreToBand(body.scoreRaw, body.scoreMax);
      const xpEarned = Math.max(5, body.scoreRaw * 10 + 5);

      const attempt = await prisma.attempt.create({
        data: {
          userId,
          contentItemId: body.contentItemId,
          roadmapItemId: body.roadmapItemId ?? null,
          skill: body.skill as Skill,
          answers: body.answers as Prisma.InputJsonValue,
          scoreRaw: body.scoreRaw,
          scoreMax: body.scoreMax,
          estimatedBand,
          xpEarned,
          timeSec: body.timeSec,
          clientAttemptId: body.clientAttemptId ?? null,
        },
      });

      await prisma.userSeenItem.upsert({
        where: {
          userId_contentItemId: {
            userId,
            contentItemId: body.contentItemId,
          },
        },
        update: { seenAt: new Date() },
        create: {
          userId,
          contentItemId: body.contentItemId,
        },
      });

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      const newXp = user.xp + xpEarned;
      const newLevel = Math.floor(newXp / 100) + 1;
      await prisma.user.update({
        where: { id: userId },
        data: { xp: newXp, level: newLevel },
      });

      // Streak yangilash
      const now = new Date();
      const streak = await prisma.streak.findUnique({ where: { userId } });
      const addedMinutes = Math.max(1, Math.round(body.timeSec / 60));

      if (!streak) {
        await prisma.streak.create({
          data: {
            userId,
            currentStreak: 1,
            longestStreak: 1,
            lastActiveDate: now,
            todayMinutes: addedMinutes,
          },
        });
      } else {
        const sameDay = streak.lastActiveDate
          ? isSameUtcDay(streak.lastActiveDate, now)
          : false;
        const nextStreak = sameDay
          ? streak.currentStreak || 1
          : streak.lastActiveDate && isYesterdayUtc(streak.lastActiveDate, now)
            ? streak.currentStreak + 1
            : 1;

        await prisma.streak.update({
          where: { userId },
          data: {
            currentStreak: nextStreak,
            longestStreak: Math.max(streak.longestStreak, nextStreak),
            lastActiveDate: now,
            todayMinutes: sameDay ? streak.todayMinutes + addedMinutes : addedMinutes,
          },
        });
      }

      // Bog'langan roadmap tugunini yakunlash va keyingisini ochish
      if (body.roadmapItemId) {
        const currentNode = await prisma.roadmapItem.findFirst({
          where: {
            id: body.roadmapItemId,
            roadmap: { userId, isActive: true },
          },
        });

        if (currentNode) {
          await prisma.roadmapItem.update({
            where: { id: currentNode.id },
            data: {
              status: RoadmapItemStatus.COMPLETED,
              completedAt: now,
            },
          });

          const nextNode = await prisma.roadmapItem.findFirst({
            where: {
              roadmapId: currentNode.roadmapId,
              status: RoadmapItemStatus.LOCKED,
            },
            orderBy: [
              { weekNumber: 'asc' },
              { dayNumber: 'asc' },
              { orderIndex: 'asc' },
            ],
          });

          if (nextNode) {
            await prisma.roadmapItem.update({
              where: { id: nextNode.id },
              data: { status: RoadmapItemStatus.CURRENT },
            });
          }
        }
      }

      return reply.status(201).send({
        attempt,
        xpEarned,
        totalXp: newXp,
        level: newLevel,
      });
    }
  );
}
