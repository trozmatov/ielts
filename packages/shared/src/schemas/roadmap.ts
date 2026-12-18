import { z } from 'zod';
import { CORE_SKILLS, ROADMAP_PHASES } from '../constants/ielts.js';

export const submitAttemptSchema = z.object({
  contentItemId: z.string().min(1),
  roadmapItemId: z.string().min(1).nullable().optional(),
  skill: z.enum(CORE_SKILLS),
  answers: z.record(z.string(), z.unknown()),
  scoreRaw: z.number().int().min(0),
  scoreMax: z.number().int().positive(),
  timeSec: z.number().int().min(0).default(0),
  clientAttemptId: z.string().min(4).max(100).optional(),
});

export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;

export const miniTestCompleteSchema = z.object({
  skillScores: z.object({
    LISTENING: z.number().min(2.5).max(9).optional(),
    READING: z.number().min(2.5).max(9).optional(),
    WRITING: z.number().min(2.5).max(9).optional(),
    SPEAKING: z.number().min(2.5).max(9).optional(),
  }),
});

export type MiniTestCompleteInput = z.infer<typeof miniTestCompleteSchema>;

export const roadmapPhaseLabelsUz: Record<(typeof ROADMAP_PHASES)[number], string> = {
  FOUNDATION: '1-bosqich: Poydevor (Foundation)',
  SKILL_BUILDING: "2-bosqich: Ko'nikmani oshirish",
  EXAM_STRATEGIES: '3-bosqich: Imtihon strategiyalari',
  FULL_PRACTICE: "4-bosqich: To'liq amaliyot",
};
