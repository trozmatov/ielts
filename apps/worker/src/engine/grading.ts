import { SubmissionStatus, prisma, type Prisma } from '@ielts/db';
import {
  GRADING_JSON_SCHEMA,
  aiWritingSpeakingFeedbackSchema,
  buildSpeakingGradingPrompt,
  buildWritingGradingPrompt,
  roundToIeltsBand,
} from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { generateStructuredJson, transcribeAudioBuffer } from '../lib/gemini.js';
import { readAudioBuffer } from '../lib/storage.js';

export async function gradeWritingSubmission(submissionId: string): Promise<void> {
  const submission = await prisma.writingSubmission.findUnique({
    where: { id: submissionId },
    include: { contentItem: true },
  });

  if (!submission) return;

  await prisma.writingSubmission.update({
    where: { id: submissionId },
    data: { status: SubmissionStatus.GRADING },
  });

  try {
    const contentPayload = (submission.contentItem?.payload ?? {}) as {
      prompt?: string;
      chartData?: unknown;
    };

    const prompt = buildWritingGradingPrompt({
      taskType: submission.taskType,
      prompt: contentPayload.prompt ?? 'IELTS Writing Task',
      essayText: submission.essayText,
      chartSummary: contentPayload.chartData
        ? JSON.stringify(contentPayload.chartData)
        : undefined,
    });

    const res = await generateStructuredJson({
      model: workerEnv.GEMINI_MODEL_VALIDATOR,
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      schema: GRADING_JSON_SCHEMA,
    });

    const feedback = aiWritingSpeakingFeedbackSchema.parse(JSON.parse(res.text));
    const overallBand = roundToIeltsBand(feedback.overall);

    await recordCost({
      service: 'grading',
      model: workerEnv.GEMINI_MODEL_VALIDATOR,
      tokensIn: res.tokensIn,
      tokensOut: res.tokensOut,
    });

    await prisma.writingSubmission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.COMPLETED,
        aiFeedback: { ...feedback, overall: overallBand } as Prisma.InputJsonValue,
        overallBand,
      },
    });

    const user = await prisma.user.findUnique({ where: { id: submission.userId } });
    if (user) {
      const nextXp = user.xp + 25;
      await prisma.user.update({
        where: { id: user.id },
        data: { xp: nextXp, level: Math.floor(nextXp / 100) + 1 },
      });
    }
  } catch (err) {
    await prisma.writingSubmission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.FAILED,
        aiFeedback: {
          error: err instanceof Error ? err.message : 'Baholashda xatolik',
        },
      },
    });
    throw err;
  }
}

export async function gradeSpeakingSubmission(submissionId: string): Promise<void> {
  const submission = await prisma.speakingSubmission.findUnique({
    where: { id: submissionId },
    include: { contentItem: true },
  });

  if (!submission) return;

  await prisma.speakingSubmission.update({
    where: { id: submissionId },
    data: { status: SubmissionStatus.GRADING },
  });

  try {
    let transcript = submission.transcript?.trim() ?? '';

    if (!transcript && submission.audioKey && !submission.audioKey.startsWith('demo/')) {
      const audioBuffer = await readAudioBuffer(submission.audioKey);
      const mimeType = submission.audioKey.endsWith('.wav')
        ? 'audio/wav'
        : submission.audioKey.endsWith('.mp3')
          ? 'audio/mp3'
          : 'audio/webm';
      const stt = await transcribeAudioBuffer({ buffer: audioBuffer, mimeType });
      transcript = stt.transcript;
      await recordCost({
        service: 'grading',
        model: workerEnv.GEMINI_MODEL_TRANSCRIBE,
        tokensIn: stt.tokensIn,
        tokensOut: stt.tokensOut,
      });
    }

    if (!transcript) {
      transcript = '[No speech detected]';
    }

    const contentPayload = (submission.contentItem?.payload ?? {}) as {
      questions?: string[];
      cueCard?: { title?: string };
    };
    const promptText =
      contentPayload.cueCard?.title ??
      contentPayload.questions?.[0] ??
      'IELTS Speaking Task';

    const prompt = buildSpeakingGradingPrompt({
      part: submission.part,
      prompt: promptText,
      transcript,
      durationSec: submission.durationSec,
    });

    const res = await generateStructuredJson({
      model: workerEnv.GEMINI_MODEL_VALIDATOR,
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      schema: GRADING_JSON_SCHEMA,
    });

    const feedback = aiWritingSpeakingFeedbackSchema.parse(JSON.parse(res.text));
    const overallBand = roundToIeltsBand(feedback.overall);

    await recordCost({
      service: 'grading',
      model: workerEnv.GEMINI_MODEL_VALIDATOR,
      tokensIn: res.tokensIn,
      tokensOut: res.tokensOut,
    });

    await prisma.speakingSubmission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.COMPLETED,
        transcript,
        aiFeedback: { ...feedback, overall: overallBand } as Prisma.InputJsonValue,
        overallBand,
      },
    });

    const user = await prisma.user.findUnique({ where: { id: submission.userId } });
    if (user) {
      const nextXp = user.xp + 25;
      await prisma.user.update({
        where: { id: user.id },
        data: { xp: nextXp, level: Math.floor(nextXp / 100) + 1 },
      });
    }
  } catch (err) {
    await prisma.speakingSubmission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.FAILED,
        aiFeedback: {
          error: err instanceof Error ? err.message : 'Speaking baholashda xatolik',
        },
      },
    });
    throw err;
  }
}
