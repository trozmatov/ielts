import { z } from 'zod';

export const PLACEMENT_SECTIONS = [
  'GRAMMAR_VOCAB',
  'LISTENING',
  'READING',
  'WRITING',
  'SPEAKING',
] as const;

export type PlacementSection = (typeof PLACEMENT_SECTIONS)[number];

export const PLACEMENT_SECTION_LABELS_UZ: Record<PlacementSection, string> = {
  GRAMMAR_VOCAB: "Grammatika va lug'at",
  LISTENING: 'Tinglab tushunish (Listening)',
  READING: "O'qib tushunish (Reading)",
  WRITING: 'Yozish (Writing)',
  SPEAKING: 'Gapirish (Speaking)',
};

export const adaptiveQuestionSchema = z.object({
  id: z.string().min(1),
  band: z.number().min(4).max(8.5),
  topic: z.string().min(1),
  prompt: z.string().min(5),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
      })
    )
    .min(3)
    .max(4),
  correctAnswer: z.string().min(1),
  explanationUz: z.string().min(5),
});

export type AdaptiveQuestion = z.infer<typeof adaptiveQuestionSchema>;

export const placementProgressSchema = z.object({
  currentSection: z.enum(PLACEMENT_SECTIONS),
  answers: z.record(z.string(), z.unknown()),
});

export type PlacementProgressInput = z.infer<typeof placementProgressSchema>;

export const placementAnswersSchema = z.object({
  grammarVocab: z
    .array(
      z.object({
        questionId: z.string(),
        band: z.number(),
        answer: z.string(),
        isCorrect: z.boolean(),
      })
    )
    .default([]),
  listening: z.record(z.string(), z.string()).default({}),
  reading: z.record(z.string(), z.string()).default({}),
  writingText: z.string().default(''),
  speaking: z
    .object({
      part1Answers: z
        .array(
          z.object({
            questionId: z.string(),
            durationSec: z.number().min(0),
            audioBase64: z.string().optional(),
            note: z.string().optional(),
          })
        )
        .default([]),
      part2CueCard: z
        .object({
          durationSec: z.number().min(0),
          audioBase64: z.string().optional(),
          note: z.string().optional(),
        })
        .optional(),
    })
    .default({ part1Answers: [] }),
});

export type PlacementAnswersState = z.infer<typeof placementAnswersSchema>;

export const placementCompleteResponseSchema = z.object({
  id: z.string(),
  bands: z.object({
    grammarVocab: z.number(),
    listening: z.number(),
    reading: z.number(),
    writing: z.number(),
    speaking: z.number(),
    overall: z.number(),
  }),
  weakPoints: z.array(z.string()).length(3),
  targetGap: z.number(),
  isEstimated: z.literal(true),
  roadmapId: z.string().nullable(),
});

export type PlacementCompleteResponse = z.infer<typeof placementCompleteResponseSchema>;
