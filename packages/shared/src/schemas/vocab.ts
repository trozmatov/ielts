import { z } from 'zod';

export const vocabReviewQualitySchema = z.object({
  quality: z.number().int().min(0).max(5),
});

export type VocabReviewQualityInput = z.infer<typeof vocabReviewQualitySchema>;

export const vocabProgressSchema = z.object({
  easeFactor: z.number(),
  intervalDays: z.number().int(),
  repetitions: z.number().int(),
  nextReviewAt: z.string(),
});

export const vocabCardPublicSchema = z.object({
  id: z.string(),
  word: z.string(),
  ipa: z.string().nullable().optional(),
  partOfSpeech: z.string().nullable().optional(),
  topic: z.string(),
  cefr: z.string(),
  definitionEn: z.string(),
  translationUz: z.string(),
  exampleEn: z.string(),
  collocations: z.array(z.string()),
  audioUrl: z.string().nullable().optional(),
  progress: vocabProgressSchema.nullable().optional(),
});

export type VocabCardPublic = z.infer<typeof vocabCardPublicSchema>;
