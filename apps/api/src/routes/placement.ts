import type { FastifyInstance } from 'fastify';
import {
  ContentStatus,
  PlacementStatus,
  RoadmapItemStatus,
  RoadmapPhase,
  Skill,
  SubmissionStatus,
  prisma,
  type Prisma,
} from '@ielts/db';
import {
  buildRoadmapItemsPlan,
  calculateOverallBand,
  computeSkillWeights,
  determineTotalWeeks,
  identifyTopWeakPoints,
  placementAnswersSchema,
  placementProgressSchema,
  rawScoreToBand,
  roundToIeltsBand,
  scoreAdaptiveGrammarVocab,
} from '@ielts/shared';
import {
  PLACEMENT_GRAMMAR_BANK,
  PLACEMENT_LISTENING_SECTIONS,
  PLACEMENT_READING_PASSAGES,
  PLACEMENT_SPEAKING_PROMPTS,
  PLACEMENT_WRITING_PROMPT,
} from '../data/placementBank.js';
import { authenticate } from '../plugins/auth.js';

function estimateWritingPlacementBand(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const count = words.length;
  if (count < 25) return 4.0;
  const uniqueRatio = new Set(words.map((w) => w.toLowerCase())).size / count;
  let band = 5.0;
  if (count >= 110 && count <= 170) band += 0.5;
  if (uniqueRatio >= 0.52) band += 0.5;
  if (/\b(however|moreover|furthermore|although|consequently|therefore)\b/i.test(text)) {
    band += 0.5;
  }
  return roundToIeltsBand(Math.min(7.5, band));
}

function estimateSpeakingPlacementBand(speaking: {
  part1Answers: Array<{ durationSec: number }>;
  part2CueCard?: { durationSec: number };
}): number {
  const totalSec =
    speaking.part1Answers.reduce((sum, a) => sum + a.durationSec, 0) +
    (speaking.part2CueCard?.durationSec ?? 0);
  if (totalSec < 15) return 4.5;
  if (totalSec < 45) return 5.5;
  if (totalSec < 85) return 6.0;
  return 6.5;
}

export async function placementRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/placement/current',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;

      const [activeOrLatest, activePoolCount] = await Promise.all([
        prisma.placementResult.findFirst({
          where: { userId },
          orderBy: { startedAt: 'desc' },
        }),
        prisma.contentItem.count({
          where: { status: ContentStatus.ACTIVE },
        }),
      ]);

      return reply.send({
        placement: activeOrLatest,
        calibratedPoolAvailable: activePoolCount > 0,
        bank: {
          grammarVocab: PLACEMENT_GRAMMAR_BANK,
          listening: PLACEMENT_LISTENING_SECTIONS,
          reading: PLACEMENT_READING_PASSAGES,
          writing: PLACEMENT_WRITING_PROMPT,
          speaking: PLACEMENT_SPEAKING_PROMPTS,
        },
      });
    }
  );

  app.post(
    '/api/placement/start',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;

      const existing = await prisma.placementResult.findFirst({
        where: { userId, status: PlacementStatus.IN_PROGRESS },
        orderBy: { startedAt: 'desc' },
      });

      if (existing) {
        return reply.send({ placement: existing, resumed: true });
      }

      const created = await prisma.placementResult.create({
        data: {
          userId,
          status: PlacementStatus.IN_PROGRESS,
          currentSection: 'GRAMMAR_VOCAB',
          answers: {},
        },
      });

      return reply.status(201).send({ placement: created, resumed: false });
    }
  );

  app.patch(
    '/api/placement/:id/progress',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = placementProgressSchema.parse(request.body);
      const userId = request.authUser!.sub;

      const existing = await prisma.placementResult.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        return reply.status(404).send({
          error: 'PLACEMENT_NOT_FOUND',
          message: 'Placement test sessiyasi topilmadi',
        });
      }

      const updated = await prisma.placementResult.update({
        where: { id },
        data: {
          currentSection: body.currentSection,
          answers: body.answers as Prisma.InputJsonValue,
        },
      });

      return reply.send({ placement: updated });
    }
  );

  app.post(
    '/api/placement/:id/complete',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const userId = request.authUser!.sub;

      const existing = await prisma.placementResult.findFirst({
        where: { id, userId },
      });
      if (!existing) {
        return reply.status(404).send({
          error: 'PLACEMENT_NOT_FOUND',
          message: 'Placement test sessiyasi topilmadi',
        });
      }

      const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
      const rawAnswers = (request.body as { answers?: unknown })?.answers ?? existing.answers;
      const parsedAnswers = placementAnswersSchema.parse(rawAnswers);

      // 1. Grammar & Vocab adaptiv ball
      const grammarVocabBand = scoreAdaptiveGrammarVocab(parsedAnswers.grammarVocab);

      // 2. Listening (10 ta savol)
      const listeningQs = PLACEMENT_LISTENING_SECTIONS.flatMap((s) => s.questions);
      let listeningCorrect = 0;
      for (const q of listeningQs) {
        const given = (parsedAnswers.listening[q.id] ?? '').trim().toLowerCase();
        if (given && given === q.correctAnswer.trim().toLowerCase()) {
          listeningCorrect += 1;
        }
      }
      const listeningBand = rawScoreToBand(listeningCorrect, listeningQs.length);

      // 3. Reading (10 ta savol)
      const readingQs = PLACEMENT_READING_PASSAGES.flatMap((p) => p.questions);
      let readingCorrect = 0;
      for (const q of readingQs) {
        const given = (parsedAnswers.reading[q.id] ?? '').trim().toLowerCase();
        if (given && given === q.correctAnswer.trim().toLowerCase()) {
          readingCorrect += 1;
        }
      }
      const readingBand = rawScoreToBand(readingCorrect, readingQs.length);

      // 4. Writing & Speaking boshlang'ich taxminiy baho (4-bosqichda chuqur AI baholashga yuboriladi)
      const writingBand = estimateWritingPlacementBand(parsedAnswers.writingText);
      const speakingBand = estimateSpeakingPlacementBand(parsedAnswers.speaking);

      const overallBand = calculateOverallBand({
        listening: listeningBand,
        reading: readingBand,
        writing: writingBand,
        speaking: speakingBand,
      });

      const weakPoints = identifyTopWeakPoints({
        LISTENING: listeningBand,
        READING: readingBand,
        WRITING: writingBand,
        SPEAKING: speakingBand,
      });

      await prisma.placementResult.update({
        where: { id },
        data: {
          status: PlacementStatus.COMPLETED,
          currentSection: 'SPEAKING',
          answers: parsedAnswers as unknown as Prisma.InputJsonValue,
          grammarVocabBand,
          listeningBand,
          readingBand,
          writingBand,
          speakingBand,
          overallBand,
          weakPoints,
          completedAt: new Date(),
        },
      });

      if (parsedAnswers.writingText.trim().length > 0) {
        const words = parsedAnswers.writingText.trim().split(/\s+/).filter(Boolean).length;
        await prisma.writingSubmission.create({
          data: {
            userId,
            placementId: id,
            taskType: 'placement_task2',
            essayText: parsedAnswers.writingText,
            wordCount: words,
            status: SubmissionStatus.COMPLETED,
            overallBand: writingBand,
          },
        });
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          estimatedBands: {
            listening: listeningBand,
            reading: readingBand,
            writing: writingBand,
            speaking: speakingBand,
            overall: overallBand,
          },
        },
      });

      // Shaxsiy Roadmap yaratish
      const skillWeights = computeSkillWeights({
        LISTENING: listeningBand,
        READING: readingBand,
        WRITING: writingBand,
        SPEAKING: speakingBand,
      });
      const totalWeeks = determineTotalWeeks(
        user.examDate,
        user.targetBand,
        overallBand
      );
      const planItems = buildRoadmapItemsPlan({
        totalWeeks,
        dailyMinutes: user.dailyMinutes,
        skillWeights,
      });

      await prisma.roadmap.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });

      const roadmap = await prisma.roadmap.create({
        data: {
          userId,
          targetBand: user.targetBand,
          examDate: user.examDate,
          dailyMinutes: user.dailyMinutes,
          skillWeights: skillWeights as Prisma.InputJsonValue,
          currentPhase: RoadmapPhase.FOUNDATION,
          totalWeeks,
          isActive: true,
          items: {
            create: planItems.map((it) => ({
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
          },
        },
      });

      return reply.send({
        id,
        bands: {
          grammarVocab: grammarVocabBand,
          listening: listeningBand,
          reading: readingBand,
          writing: writingBand,
          speaking: speakingBand,
          overall: overallBand,
        },
        weakPoints,
        targetGap: Number(Math.max(0, user.targetBand - overallBand).toFixed(1)),
        isEstimated: true,
        roadmapId: roadmap.id,
      });
    }
  );
}
