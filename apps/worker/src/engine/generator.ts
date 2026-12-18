import {
  CEFR_BY_BAND,
  LISTENING_ACCENTS,
  buildListeningGeneratorPrompt,
  buildReadingGeneratorPrompt,
  getListeningJsonSchema,
  getReadingJsonSchema,
  listeningContentSchema,
  readingContentSchema,
  type ListeningAccent,
  type ListeningContentPayload,
  type ListeningExerciseType,
  type ReadingContentPayload,
  type ReadingExerciseType,
} from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { generateStructuredJson } from '../lib/gemini.js';
import { getCachedJson, makeCacheKey, setCachedJson } from '../lib/redisCache.js';

export interface GenerateContentParams {
  jobId: string;
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  topic: string;
  attemptNumber: number;
  previousRejectionReason?: string;
}

export interface GeneratedContentOutput {
  payload: ReadingContentPayload | ListeningContentPayload;
  cefr: string;
  costUsd: number;
}

function getCefrForBand(band: number): string {
  const rounded = Math.round(band * 2) / 2;
  return CEFR_BY_BAND[rounded] ?? 'B2';
}

function pickAccent(seed: number): ListeningAccent {
  return LISTENING_ACCENTS[seed % LISTENING_ACCENTS.length] ?? 'british';
}

export async function generateContentPayload(
  params: GenerateContentParams
): Promise<GeneratedContentOutput> {
  const cefr = getCefrForBand(params.band);
  const accent = pickAccent(params.attemptNumber + params.topic.length);

  const promptData =
    params.skill === 'READING'
      ? buildReadingGeneratorPrompt({
          type: params.type as ReadingExerciseType,
          band: params.band,
          topic: params.topic,
          cefr,
        })
      : buildListeningGeneratorPrompt({
          type: params.type as ListeningExerciseType,
          band: params.band,
          topic: params.topic,
          accent,
          cefr,
        });

  const retryAddendum = params.previousRejectionReason
    ? `\n\nIMPORTANT FIX REQUIRED FROM PREVIOUS ATTEMPT:\n${params.previousRejectionReason}\nDo NOT repeat this mistake.`
    : '';

  const fullPrompt = `${promptData.userPrompt}${retryAddendum}`;

  const cacheKey = makeCacheKey('gen', {
    skill: params.skill,
    type: params.type,
    band: params.band,
    topic: params.topic,
    attempt: params.attemptNumber,
    model: workerEnv.GEMINI_MODEL_GENERATOR,
  });

  if (!params.previousRejectionReason) {
    const cached = await getCachedJson<ReadingContentPayload | ListeningContentPayload>(
      cacheKey
    );
    if (cached) {
      return { payload: cached, cefr, costUsd: 0 };
    }
  }

  const schema =
    params.skill === 'READING'
      ? getReadingJsonSchema(params.type as ReadingExerciseType)
      : getListeningJsonSchema(params.type as ListeningExerciseType);

  const genResult = await generateStructuredJson({
    model: workerEnv.GEMINI_MODEL_GENERATOR,
    systemInstruction: promptData.systemInstruction,
    userPrompt: fullPrompt,
    schema,
  });

  const parsedJson = JSON.parse(genResult.text) as unknown;

  const validated =
    params.skill === 'READING'
      ? readingContentSchema.parse(parsedJson)
      : listeningContentSchema.parse(parsedJson);

  const costUsd = await recordCost({
    service: 'generator',
    model: workerEnv.GEMINI_MODEL_GENERATOR,
    jobId: params.jobId,
    tokensIn: genResult.tokensIn,
    tokensOut: genResult.tokensOut,
  });

  if (!params.previousRejectionReason) {
    await setCachedJson(cacheKey, validated);
  }

  return { payload: validated, cefr, costUsd };
}
