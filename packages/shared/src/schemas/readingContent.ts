import { z } from 'zod';

export const READING_TYPES = [
  'tfng',
  'ynng',
  'matching_headings',
  'sentence_completion',
  'skimming',
  'context_vocab',
] as const;

export type ReadingExerciseType = (typeof READING_TYPES)[number];

export const extractedVocabItemSchema = z.object({
  word: z.string().min(2).max(60),
  ipa: z.string().min(1).max(60).optional(),
  partOfSpeech: z.string().min(1).max(30),
  cefr: z.enum(['B1', 'B2', 'C1', 'C2']),
  definitionEn: z.string().min(8).max(300),
  translationUz: z.string().min(2).max(160),
  exampleEn: z.string().min(10).max(300),
  collocations: z.array(z.string().min(2).max(80)).min(1).max(5),
});

export type ExtractedVocabItem = z.infer<typeof extractedVocabItemSchema>;

export const readingPassageParagraphSchema = z.object({
  label: z.string().min(1).max(4),
  text: z.string().min(40),
});

export const readingOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const readingQuestionSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  prompt: z.string().min(5),
  wordLimit: z.number().int().positive().max(4).optional(),
  options: z.array(readingOptionSchema).optional(),
  correctAnswer: z.string().min(1),
  evidenceQuote: z.string().min(5),
  explanationUz: z.string().min(10),
});

export type ReadingQuestion = z.infer<typeof readingQuestionSchema>;

const readingBaseSchema = z.object({
  title: z.string().min(5).max(160),
  topic: z.string().min(2).max(60),
  band: z.number().min(4).max(8.5),
  cefr: z.enum(['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2']),
  estimatedMinutes: z.number().int().min(3).max(7),
  paragraphs: z.array(readingPassageParagraphSchema).min(2).max(7),
  questions: z.array(readingQuestionSchema).min(3).max(6),
  extractedVocab: z.array(extractedVocabItemSchema).min(2).max(6),
});

export const tfngReadingSchema = readingBaseSchema.extend({
  type: z.literal('tfng'),
});

export const ynngReadingSchema = readingBaseSchema.extend({
  type: z.literal('ynng'),
});

export const matchingHeadingsReadingSchema = readingBaseSchema.extend({
  type: z.literal('matching_headings'),
  headings: z.array(readingOptionSchema).min(4).max(9),
});

export const sentenceCompletionReadingSchema = readingBaseSchema.extend({
  type: z.literal('sentence_completion'),
});

export const skimmingReadingSchema = readingBaseSchema.extend({
  type: z.literal('skimming'),
  skimTimeLimitSec: z.number().int().min(45).max(180),
});

export const contextVocabReadingSchema = readingBaseSchema.extend({
  type: z.literal('context_vocab'),
});

export const readingContentSchema = z.discriminatedUnion('type', [
  tfngReadingSchema,
  ynngReadingSchema,
  matchingHeadingsReadingSchema,
  sentenceCompletionReadingSchema,
  skimmingReadingSchema,
  contextVocabReadingSchema,
]);

export type ReadingContentPayload = z.infer<typeof readingContentSchema>;

const extractedVocabJsonSchema = {
  type: 'array',
  minItems: 3,
  maxItems: 5,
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
};

export function getReadingJsonSchema(type: ReadingExerciseType): Record<string, unknown> {
  const properties: Record<string, unknown> = {
    type: { type: 'string', enum: [type] },
    title: { type: 'string' },
    topic: { type: 'string' },
    band: { type: 'number' },
    cefr: { type: 'string', enum: ['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2'] },
    estimatedMinutes: { type: 'integer', minimum: 3, maximum: 7 },
    paragraphs: {
      type: 'array',
      minItems: 3,
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['label', 'text'],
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
    extractedVocab: extractedVocabJsonSchema,
  };

  const required = [
    'type',
    'title',
    'topic',
    'band',
    'cefr',
    'estimatedMinutes',
    'paragraphs',
    'questions',
    'extractedVocab',
  ];

  if (type === 'matching_headings') {
    properties.headings = {
      type: 'array',
      minItems: 5,
      maxItems: 8,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['id', 'text'],
      },
    };
    required.push('headings');
  }

  if (type === 'skimming') {
    properties.skimTimeLimitSec = { type: 'integer', minimum: 45, maximum: 150 };
    required.push('skimTimeLimitSec');
  }

  return {
    type: 'object',
    properties,
    required,
  };
}
