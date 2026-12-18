import { z } from 'zod';
import { CORE_SKILLS } from '../constants/ielts.js';

export const questionOptionSchema = z.object({
  id: z.string(),
  text: z.string(),
});

export const readingListeningQuestionSchema = z.object({
  id: z.string(),
  order: z.number().int().positive(),
  kind: z.enum([
    'mcq',
    'tfng',
    'ynng',
    'gap_fill',
    'matching_headings',
    'map_labelling',
    'dictation',
  ]),
  prompt: z.string(),
  wordLimit: z.number().int().positive().max(5).optional(),
  options: z.array(questionOptionSchema).optional(),
  correctAnswer: z.union([z.string(), z.array(z.string())]),
  explanationUz: z.string(),
});

export type ReadingListeningQuestion = z.infer<typeof readingListeningQuestionSchema>;

export const reportContentSchema = z.object({
  contentItemId: z.string().min(1),
  reason: z.enum([
    'WRONG_ANSWER_KEY',
    'UNCLEAR_QUESTION',
    'AUDIO_ISSUE',
    'TYPO_OR_GRAMMAR',
    'OTHER',
  ]),
  comment: z.string().trim().max(500).optional(),
});

export type ReportContentInput = z.infer<typeof reportContentSchema>;

export const aiWritingSpeakingFeedbackSchema = z.object({
  criterion_scores: z.record(z.string(), z.number().min(0).max(9)),
  overall: z.number().min(0).max(9),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  corrected_version: z.string(),
  uz_explanation: z.string(),
});

export type AiWritingSpeakingFeedback = z.infer<typeof aiWritingSpeakingFeedbackSchema>;

export const skillEnumSchema = z.enum(CORE_SKILLS);
