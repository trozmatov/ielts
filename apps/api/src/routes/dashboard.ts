import type { FastifyInstance } from 'fastify';
import { PlacementStatus, RoadmapItemStatus, prisma } from '@ielts/db';
import { authenticate } from '../plugins/auth.js';

export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/dashboard',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;

      const [user, streak, latestPlacement, activeRoadmap] = await Promise.all([
        prisma.user.findUniqueOrThrow({ where: { id: userId } }),
        prisma.streak.findUnique({ where: { userId } }),
        prisma.placementResult.findFirst({
          where: { userId },
          orderBy: { startedAt: 'desc' },
        }),
        prisma.roadmap.findFirst({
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
        }),
      ]);

      const daysUntilExam = user.examDate
        ? Math.max(0, Math.ceil((user.examDate.getTime() - Date.now()) / 86_400_000))
        : null;

      let todayPlan: typeof activeRoadmap extends null ? never : NonNullable<typeof activeRoadmap>['items'] = [];
      let currentItem = null;

      if (activeRoadmap) {
        currentItem =
          activeRoadmap.items.find((i) => i.status === RoadmapItemStatus.CURRENT) ??
          activeRoadmap.items.find((i) => i.status === RoadmapItemStatus.LOCKED) ??
          null;

        const targetWeek = currentItem?.weekNumber ?? 1;
        const targetDay = currentItem?.dayNumber ?? 1;
        todayPlan = activeRoadmap.items.filter(
          (i) => i.weekNumber === targetWeek && i.dayNumber === targetDay
        );
      }

      const placementCompleted = latestPlacement?.status === PlacementStatus.COMPLETED;

      const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);
      const weeklyAttempts = await prisma.attempt.findMany({
        where: { userId, createdAt: { gte: sevenDaysAgo } },
        select: { skill: true, scoreRaw: true, scoreMax: true },
      });

      const weeklyBySkill: Record<string, { attempts: number; avgPct: number }> = {};
      for (const s of ['LISTENING', 'READING', 'WRITING', 'SPEAKING']) {
        const rows = weeklyAttempts.filter((a) => a.skill === s);
        const avgPct =
          rows.length > 0
            ? Math.round(
                (rows.reduce(
                  (sum, r) => sum + (r.scoreMax > 0 ? r.scoreRaw / r.scoreMax : 0),
                  0
                ) /
                  rows.length) *
                  100
              )
            : 0;
        weeklyBySkill[s] = { attempts: rows.length, avgPct };
      }

      return reply.send({
        user: {
          name: user.name,
          targetBand: user.targetBand,
          dailyMinutes: user.dailyMinutes,
          xp: user.xp,
          level: user.level,
          estimatedBands: user.estimatedBands,
        },
        streak: {
          currentStreak: streak?.currentStreak ?? 0,
          longestStreak: streak?.longestStreak ?? 0,
          todayMinutes: streak?.todayMinutes ?? 0,
        },
        daysUntilExam,
        placementStatus: latestPlacement?.status ?? null,
        todayPlan,
        weeklyReport: {
          totalAttempts: weeklyAttempts.length,
          bySkill: weeklyBySkill,
        },
        continueTarget: !placementCompleted
          ? { route: '/placement', label: 'Placement testni boshlash' }
          : currentItem
            ? {
                route: `/practice?skill=${currentItem.skill}&type=${currentItem.exerciseType}&roadmapItemId=${currentItem.id}`,
                label: 'Bugungi mashqni davom ettirish',
              }
            : { route: '/roadmap', label: 'Roadmapni ko‘rish' },
      });
    }
  );
}
