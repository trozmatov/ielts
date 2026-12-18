import { z } from 'zod';

export const WRITING_TYPES = [
  'paraphrase',
  'linking_words',
  'intro_thesis',
  'error_correction',
  'task1_summary',
  'task1_full',
  'task2_full',
] as const;

export type WritingExerciseType = (typeof WRITING_TYPES)[number];

export const SPEAKING_TYPES = [
  'part1',
  'part2_cue_card',
  'part3',
  'shadowing',
  'pronunciation',
] as const;

export type SpeakingExerciseType = (typeof SPEAKING_TYPES)[number];

export const modelAnswersSchema = z.object({
  band6: z.string().min(15),
  band7: z.string().min(15),
  band8: z.string().min(15),
});

export type ModelAnswers = z.infer<typeof modelAnswersSchema>;

export const task1ChartDataSchema = z.object({
  chartType: z.enum(['bar', 'line', 'pie']),
  title: z.string().min(3).max(160),
  unit: z.string().max(40).optional(),
  labels: z.array(z.string().min(1)).min(3).max(10),
  datasets: z
    .array(
      z.object({
        label: z.string().min(1),
        data: z.array(z.number()).min(3).max(10),
      })
    )
    .min(1)
    .max(4),
});

export type Task1ChartData = z.infer<typeof task1ChartDataSchema>;

export const writingContentSchema = z.object({
  type: z.enum(WRITING_TYPES),
  title: z.string().min(5).max(160),
  topic: z.string().min(2).max(60),
  band: z.number().min(4).max(8.5),
  cefr: z.enum(['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2']),
  prompt: z.string().min(10),
  sourceText: z.string().optional(),
  chartData: task1ChartDataSchema.optional(),
  minWords: z.number().int().min(10).max(300),
  maxWords: z.number().int().min(20).max(400),
  tipsUz: z.array(z.string().min(5)).min(1).max(4),
  modelAnswers: modelAnswersSchema,
});

export type WritingContentPayload = z.infer<typeof writingContentSchema>;

export const speakingCueCardSchema = z.object({
  title: z.string().min(5),
  bullets: z.array(z.string().min(3)).min(3).max(5),
  prepSeconds: z.number().int().default(60),
  speakSeconds: z.number().int().default(120),
});

export const speakingContentSchema = z.object({
  type: z.enum(SPEAKING_TYPES),
  title: z.string().min(5).max(160),
  topic: z.string().min(2).max(60),
  band: z.number().min(4).max(8.5),
  cefr: z.enum(['B1', 'B1+', 'B2', 'B2+', 'C1', 'C1+', 'C2']),
  questions: z.array(z.string().min(5)).min(1).max(5),
  cueCard: speakingCueCardSchema.optional(),
  shadowingText: z.string().optional(),
  targetPhonemes: z.array(z.string()).optional(),
  tipsUz: z.array(z.string().min(5)).min(1).max(4),
  modelAnswers: modelAnswersSchema,
});

export type SpeakingContentPayload = z.infer<typeof speakingContentSchema>;

export const writingSubmitSchema = z.object({
  contentItemId: z.string().optional(),
  taskType: z.enum(WRITING_TYPES),
  prompt: z.string().min(5),
  essayText: z.string().trim().min(15, 'Javob juda qisqa (kamida 15 ta belgi)'),
  chartSummary: z.string().optional(),
});

export type WritingSubmitInput = z.infer<typeof writingSubmitSchema>;

export const speakingSubmitSchema = z.object({
  contentItemId: z.string().optional(),
  part: z.enum(SPEAKING_TYPES),
  prompt: z.string().min(5),
  durationSec: z.number().int().min(1).max(600),
  audioBase64: z.string().optional(),
  mimeType: z.string().default('audio/webm'),
  transcriptFallback: z.string().optional(),
});

export type SpeakingSubmitInput = z.infer<typeof speakingSubmitSchema>;
