import { ContentStatus, Skill, prisma, type Prisma } from '@ielts/db';
import {
  CEFR_BY_BAND,
  buildSpeakingGeneratorPrompt,
  buildWritingGeneratorPrompt,
  speakingContentSchema,
  writingContentSchema,
  type SpeakingContentPayload,
  type SpeakingExerciseType,
  type WritingContentPayload,
  type WritingExerciseType,
} from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { generateStructuredJson } from '../lib/gemini.js';

const WRITING_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    type: { type: 'string' },
    title: { type: 'string' },
    topic: { type: 'string' },
    band: { type: 'number' },
    cefr: { type: 'string', enum: ['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2'] },
    prompt: { type: 'string' },
    sourceText: { type: 'string' },
    chartData: {
      type: 'object',
      properties: {
        chartType: { type: 'string', enum: ['bar', 'line', 'pie'] },
        title: { type: 'string' },
        unit: { type: 'string' },
        labels: { type: 'array', items: { type: 'string' } },
        datasets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              data: { type: 'array', items: { type: 'number' } },
            },
            required: ['label', 'data'],
          },
        },
      },
      required: ['chartType', 'title', 'labels', 'datasets'],
    },
    minWords: { type: 'integer' },
    maxWords: { type: 'integer' },
    tipsUz: { type: 'array', items: { type: 'string' } },
    modelAnswers: {
      type: 'object',
      properties: {
        band6: { type: 'string' },
        band7: { type: 'string' },
        band8: { type: 'string' },
      },
      required: ['band6', 'band7', 'band8'],
    },
  },
  required: [
    'type',
    'title',
    'topic',
    'band',
    'cefr',
    'prompt',
    'minWords',
    'maxWords',
    'tipsUz',
    'modelAnswers',
  ],
};

const SPEAKING_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    type: { type: 'string' },
    title: { type: 'string' },
    topic: { type: 'string' },
    band: { type: 'number' },
    cefr: { type: 'string', enum: ['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2'] },
    questions: { type: 'array', items: { type: 'string' } },
    cueCard: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        bullets: { type: 'array', items: { type: 'string' } },
        prepSeconds: { type: 'integer' },
        speakSeconds: { type: 'integer' },
      },
      required: ['title', 'bullets', 'prepSeconds', 'speakSeconds'],
    },
    shadowingText: { type: 'string' },
    targetPhonemes: { type: 'array', items: { type: 'string' } },
    tipsUz: { type: 'array', items: { type: 'string' } },
    modelAnswers: {
      type: 'object',
      properties: {
        band6: { type: 'string' },
        band7: { type: 'string' },
        band8: { type: 'string' },
      },
      required: ['band6', 'band7', 'band8'],
    },
  },
  required: [
    'type',
    'title',
    'topic',
    'band',
    'cefr',
    'questions',
    'tipsUz',
    'modelAnswers',
  ],
};

export async function generateWritingOrSpeakingItem(params: {
  skill: 'WRITING' | 'SPEAKING';
  type: string;
  band: number;
  topic: string;
}): Promise<{ id: string; payload: WritingContentPayload | SpeakingContentPayload }> {
  const cefr = CEFR_BY_BAND[Math.round(params.band * 2) / 2] ?? 'B2';

  const prompt =
    params.skill === 'WRITING'
      ? buildWritingGeneratorPrompt({
          type: params.type as WritingExerciseType,
          band: params.band,
          topic: params.topic,
          cefr,
        })
      : buildSpeakingGeneratorPrompt({
          type: params.type as SpeakingExerciseType,
          band: params.band,
          topic: params.topic,
          cefr,
        });

  const genRes = await generateStructuredJson({
    model: workerEnv.GEMINI_MODEL_GENERATOR,
    systemInstruction: prompt.systemInstruction,
    userPrompt: prompt.userPrompt,
    schema: params.skill === 'WRITING' ? WRITING_JSON_SCHEMA : SPEAKING_JSON_SCHEMA,
  });

  const payload =
    params.skill === 'WRITING'
      ? writingContentSchema.parse(JSON.parse(genRes.text))
      : speakingContentSchema.parse(JSON.parse(genRes.text));

  await recordCost({
    service: 'generator',
    model: workerEnv.GEMINI_MODEL_GENERATOR,
    tokensIn: genRes.tokensIn,
    tokensOut: genRes.tokensOut,
  });

  const created = await prisma.contentItem.create({
    data: {
      skill: params.skill as Skill,
      type: params.type,
      band: params.band,
      topic: params.topic,
      cefr,
      status: ContentStatus.BETA,
      payload: payload as unknown as Prisma.InputJsonValue,
      itemStat: { create: {} },
    },
  });

  return { id: created.id, payload };
}
