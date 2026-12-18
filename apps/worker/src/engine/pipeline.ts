import { ContentStatus, JobStatus, Skill, prisma, type Prisma } from '@ielts/db';
import type { ListeningContentPayload } from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { checkDailyBudget, recordCost } from '../lib/costTracker.js';
import { embedText768 } from '../lib/gemini.js';
import {
  checkVectorDuplicate,
  extractFullText,
  runAutomatedChecks,
} from './checks.js';
import { generateContentPayload } from './generator.js';
import { generateListeningAudio } from './tts.js';
import { validateContentBlind } from './validator.js';
import { extractAndSaveVocabCards } from './vocabExtractor.js';

export interface ContentPipelineInput {
  jobId?: string;
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
  priority?: number;
  synthesizeVocabAudio?: boolean;
}

export interface ContentPipelineResult {
  jobId: string;
  status: 'BETA' | 'REJECTED';
  contentItemId?: string;
  attemptsUsed: number;
  totalCostUsd: number;
  reason?: string;
}

const MAX_PIPELINE_ATTEMPTS = 2;

export async function runContentPipeline(
  input: ContentPipelineInput
): Promise<ContentPipelineResult> {
  const priority = input.priority ?? 0;

  const budget = await checkDailyBudget(priority);
  if (!budget.allowed) {
    throw new Error(
      `Kunlik AI budjeti ($${budget.limitUsd}) tugadi (sarflangan: $${budget.spentTodayUsd.toFixed(4)})`
    );
  }

  const job = input.jobId
    ? await prisma.generationJob.findUniqueOrThrow({ where: { id: input.jobId } })
    : await prisma.generationJob.create({
        data: {
          skill: input.skill as Skill,
          type: input.type,
          band: input.band,
          topic: input.topic,
          priority,
          status: JobStatus.QUEUED,
          logs: [],
        },
      });

  const logs: Array<{ ts: string; step: string; detail: string }> = Array.isArray(job.logs)
    ? (job.logs as Array<{ ts: string; step: string; detail: string }>)
    : [];

  const pushLog = (step: string, detail: string) => {
    logs.push({ ts: new Date().toISOString(), step, detail });
  };

  let totalCostUsd = Number(job.costUsd ?? 0);
  let lastRejectionReason = '';

  for (let attempt = 1; attempt <= MAX_PIPELINE_ATTEMPTS; attempt++) {
    try {
      await prisma.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.GENERATING,
          attempts: attempt,
          logs: logs as Prisma.InputJsonValue,
        },
      });

      pushLog('GENERATOR', `${attempt}-urinish boshlandi (${workerEnv.GEMINI_MODEL_GENERATOR})`);
      const generated = await generateContentPayload({
        jobId: job.id,
        skill: input.skill,
        type: input.type,
        band: input.band,
        topic: input.topic,
        attemptNumber: attempt,
        previousRejectionReason: lastRejectionReason || undefined,
      });
      totalCostUsd += generated.costUsd;

      // 2. Kodli avtomatik tekshiruvlar
      const autoCheck = runAutomatedChecks(input.skill, generated.payload);
      if (!autoCheck.passed) {
        lastRejectionReason = `Avtomatik tekshiruv xatosi: ${autoCheck.errors.join('; ')}`;
        pushLog('AUTO_CHECK_FAILED', lastRejectionReason);
        continue;
      }
      pushLog(
        'AUTO_CHECK_PASSED',
        `So'zlar: ${autoCheck.metrics.wordCount}, FK Grade: ${autoCheck.metrics.fleschKincaidGrade}`
      );

      // 2b. Embedding va pgvector takrorlanmaslik (> 0.90 rad etiladi)
      const fullText = `${generated.payload.title}\n${extractFullText(input.skill, generated.payload)}`;
      const embedRes = await embedText768(fullText);
      totalCostUsd += await recordCost({
        service: 'embedding',
        model: workerEnv.GEMINI_EMBEDDING_MODEL,
        jobId: job.id,
        tokensIn: embedRes.tokensIn,
      });

      const dupCheck = await checkVectorDuplicate(embedRes.values, 0.9);
      if (dupCheck.isDuplicate) {
        lastRejectionReason = `Takroriy kontent aniqlandi (o'xshashlik ${dupCheck.maxSimilarity}, ID: ${dupCheck.similarItemId})`;
        pushLog('DUPLICATE_REJECTED', lastRejectionReason);
        continue;
      }

      // 3. Kuchliroq model bilan javob kalitisiz Validator
      await prisma.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.VALIDATING,
          logs: logs as Prisma.InputJsonValue,
        },
      });

      pushLog('VALIDATOR', `Kalitsiz tekshiruv boshlandi (${workerEnv.GEMINI_MODEL_VALIDATOR})`);
      const validation = await validateContentBlind({
        jobId: job.id,
        skill: input.skill,
        payload: generated.payload,
      });
      totalCostUsd += validation.costUsd;

      if (!validation.passed) {
        lastRejectionReason = `Validator rad etdi: ${validation.mismatches.join('; ')}`;
        pushLog('VALIDATOR_FAILED', lastRejectionReason);
        continue;
      }
      pushLog('VALIDATOR_PASSED', 'Javoblar 100% mos va sifat tasdiqlandi');

      // 4. Media (Listening TTS -> Object Storage)
      let audioKey: string | null = null;
      if (input.skill === 'LISTENING') {
        pushLog('TTS_MEDIA', `Audio yaratilmoqda (${workerEnv.GEMINI_MODEL_TTS})`);
        const tts = await generateListeningAudio({
          jobId: job.id,
          payload: generated.payload as ListeningContentPayload,
        });
        audioKey = tts.audioKey;
        totalCostUsd += tts.costUsd;
        pushLog('TTS_UPLOADED', `Audio saqlandi: ${audioKey}`);
      }

      // 5. Nashr (BETA holatida content_items + item_stats + vocab_cards)
      const contentItem = await prisma.contentItem.create({
        data: {
          skill: input.skill as Skill,
          type: input.type,
          band: input.band,
          topic: input.topic,
          cefr: generated.cefr,
          status: ContentStatus.BETA,
          payload: generated.payload as unknown as Prisma.InputJsonValue,
          audioKey,
          itemStat: { create: {} },
        },
      });

      const vectorLiteral = `[${embedRes.values.join(',')}]`;
      await prisma.$executeRaw`
        UPDATE content_items
        SET embedding = ${vectorLiteral}::vector
        WHERE id = ${contentItem.id}
      `;

      const vocabCount = await extractAndSaveVocabCards({
        items: generated.payload.extractedVocab,
        topic: input.topic,
        sourceContentId: contentItem.id,
        jobId: job.id,
        synthesizeAudio: input.synthesizeVocabAudio ?? false,
      });

      pushLog('PUBLISHED_BETA', `ContentItem=${contentItem.id}, Vocab=${vocabCount}`);

      await prisma.generationJob.update({
        where: { id: job.id },
        data: {
          status: JobStatus.BETA,
          contentItemId: contentItem.id,
          costUsd: Number(totalCostUsd.toFixed(6)),
          errorMessage: null,
          logs: logs as Prisma.InputJsonValue,
        },
      });

      return {
        jobId: job.id,
        status: 'BETA',
        contentItemId: contentItem.id,
        attemptsUsed: attempt,
        totalCostUsd: Number(totalCostUsd.toFixed(6)),
      };
    } catch (err) {
      lastRejectionReason = err instanceof Error ? err.message : String(err);
      pushLog('ERROR', `${attempt}-urinishda xatolik: ${lastRejectionReason}`);
    }
  }

  await prisma.generationJob.update({
    where: { id: job.id },
    data: {
      status: JobStatus.REJECTED,
      errorMessage: lastRejectionReason,
      costUsd: Number(totalCostUsd.toFixed(6)),
      logs: logs as Prisma.InputJsonValue,
    },
  });

  return {
    jobId: job.id,
    status: 'REJECTED',
    attemptsUsed: MAX_PIPELINE_ATTEMPTS,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    reason: lastRejectionReason,
  };
}
