import { z } from 'zod';
import { extractedVocabItemSchema } from './readingContent.js';

export const LISTENING_TYPES = [
  'form_completion',
  'mcq',
  'map_labelling',
  'dictation',
] as const;

export type ListeningExerciseType = (typeof LISTENING_TYPES)[number];

export const LISTENING_ACCENTS = ['british', 'australian', 'american'] as const;
export type ListeningAccent = (typeof LISTENING_ACCENTS)[number];

export const listeningSpeakerSchema = z.object({
  name: z.string().min(2).max(40),
  gender: z.enum(['male', 'female']),
  accent: z.enum(LISTENING_ACCENTS),
  role: z.string().min(2).max(60),
});

export const listeningScriptTurnSchema = z.object({
  speaker: z.string().min(2).max(40),
  text: z.string().min(4),
  style: z.string().min(2).max(80).default('clear and natural'),
});

export const mapLandmarkSchema = z.object({
  label: z.string().min(1).max(50),
  x: z.number().min(0).max(400),
  y: z.number().min(0).max(300),
  w: z.number().min(20).max(300),
  h: z.number().min(20).max(200),
});

export const mapPointSchema = z.object({
  label: z.string().min(1).max(3),
  x: z.number().min(15).max(385),
  y: z.number().min(15).max(285),
});

export const mapDataSchema = z.object({
  title: z.string().min(3).max(120),
  width: z.number().int().default(400),
  height: z.number().int().default(300),
  landmarks: z.array(mapLandmarkSchema).min(3).max(10),
  points: z.array(mapPointSchema).min(4).max(8),
});

export const listeningQuestionSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  prompt: z.string().min(3),
  wordLimit: z.number().int().positive().max(4).optional(),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
      })
    )
    .optional(),
  correctAnswer: z.string().min(1),
  evidenceQuote: z.string().min(4),
  explanationUz: z.string().min(10),
});

export type ListeningQuestion = z.infer<typeof listeningQuestionSchema>;

const listeningBaseSchema = z.object({
  title: z.string().min(5).max(160),
  topic: z.string().min(2).max(60),
  band: z.number().min(4).max(8.5),
  cefr: z.enum(['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2']),
  estimatedMinutes: z.number().int().min(3).max(7),
  accent: z.enum(LISTENING_ACCENTS),
  speakers: z.array(listeningSpeakerSchema).min(1).max(3),
  script: z.array(listeningScriptTurnSchema).min(2).max(24),
  questions: z.array(listeningQuestionSchema).min(3).max(6),
  extractedVocab: z.array(extractedVocabItemSchema).min(1).max(5),
});

export const formCompletionListeningSchema = listeningBaseSchema.extend({
  type: z.literal('form_completion'),
  formTitle: z.string().min(3).max(120),
});

export const mcqListeningSchema = listeningBaseSchema.extend({
  type: z.literal('mcq'),
});

export const mapLabellingListeningSchema = listeningBaseSchema.extend({
  type: z.literal('map_labelling'),
  mapData: mapDataSchema,
});

export const dictationListeningSchema = listeningBaseSchema.extend({
  type: z.literal('dictation'),
});

export const listeningContentSchema = z.discriminatedUnion('type', [
  formCompletionListeningSchema,
  mcqListeningSchema,
  mapLabellingListeningSchema,
  dictationListeningSchema,
]);

export type ListeningContentPayload = z.infer<typeof listeningContentSchema>;

export function getListeningJsonSchema(type: ListeningExerciseType): Record<string, unknown> {
  const properties: Record<string, unknown> = {
    type: { type: 'string', enum: [type] },
    title: { type: 'string' },
    topic: { type: 'string' },
    band: { type: 'number' },
    cefr: { type: 'string', enum: ['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2'] },
    estimatedMinutes: { type: 'integer', minimum: 3, maximum: 7 },
    accent: { type: 'string', enum: [...LISTENING_ACCENTS] },
    speakers: {
      type: 'array',
      minItems: 1,
      maxItems: 2,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          gender: { type: 'string', enum: ['male', 'female'] },
          accent: { type: 'string', enum: [...LISTENING_ACCENTS] },
          role: { type: 'string' },
        },
        required: ['name', 'gender', 'accent', 'role'],
      },
    },
    script: {
      type: 'array',
      minItems: 3,
      maxItems: 18,
      items: {
        type: 'object',
        properties: {
          speaker: { type: 'string' },
          text: { type: 'string' },
          style: { type: 'string' },
        },
        required: ['speaker', 'text', 'style'],
      },
    },
    questions: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          order: { type: 'integer' },
          prompt: { type: 'string' },
          wordLimit: { type: 'integer' },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['id', 'text'],
            },
          },
          correctAnswer: { type: 'string' },
          evidenceQuote: { type: 'string' },
          explanationUz: { type: 'string' },
        },
        required: ['id', 'order', 'prompt', 'correctAnswer', 'evidenceQuote', 'explanationUz'],
      },
    },
    extractedVocab: {
      type: 'array',
      minItems: 2,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          ipa: { type: 'string' },
          partOfSpeech: { type: 'string' },
          cefr: { type: 'string', enum: ['B1', 'B2', 'C1', 'C2'] },
          definitionEn: { type: 'string' },
          translationUz: { type: 'string' },
          exampleEn: { type: 'string' },
          collocations: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 4 },
        },
        required: ['word', 'partOfSpeech', 'cefr', 'definitionEn', 'translationUz', 'exampleEn', 'collocations'],
      },
    },
  };

  const required = [
    'type',
    'title',
    'topic',
    'band',
    'cefr',
    'estimatedMinutes',
    'accent',
    'speakers',
    'script',
    'questions',
    'extractedVocab',
  ];

  if (type === 'form_completion') {
    properties.formTitle = { type: 'string' };
    required.push('formTitle');
  }

  if (type === 'map_labelling') {
    properties.mapData = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        width: { type: 'integer' },
        height: { type: 'integer' },
        landmarks: {
          type: 'array',
          minItems: 3,
          maxItems: 8,
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              x: { type: 'number' },
              y: { type: 'number' },
              w: { type: 'number' },
              h: { type: 'number' },
            },
            required: ['label', 'x', 'y', 'w', 'h'],
          },
        },
        points: {
          type: 'array',
          minItems: 5,
          maxItems: 7,
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              x: { type: 'number' },
              y: { type: 'number' },
            },
            required: ['label', 'x', 'y'],
          },
        },
      },
      required: ['title', 'width', 'height', 'landmarks', 'points'],
    };
    required.push('mapData');
  }

  return {
    type: 'object',
    properties,
    required,
  };
}
