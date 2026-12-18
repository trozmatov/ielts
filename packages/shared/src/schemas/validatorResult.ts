import { z } from 'zod';

export const validatorSolvedAnswerSchema = z.object({
  questionId: z.string().min(1),
  answer: z.string().min(1),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().min(4),
});

export const validatorResultSchema = z.object({
  solvedAnswers: z.array(validatorSolvedAnswerSchema).min(1),
  hasMultipleValidAnswers: z.boolean(),
  distractorsLogical: z.boolean(),
  explanationsAccurate: z.boolean(),
  languageNatural: z.boolean(),
  issues: z.array(z.string()),
  approved: z.boolean(),
});

export type ValidatorResult = z.infer<typeof validatorResultSchema>;

export const VALIDATOR_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    solvedAnswers: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          questionId: { type: 'string' },
          answer: { type: 'string' },
          confidence: { type: 'number' },
          reasoning: { type: 'string' },
        },
        required: ['questionId', 'answer', 'confidence', 'reasoning'],
      },
    },
    hasMultipleValidAnswers: { type: 'boolean' },
    distractorsLogical: { type: 'boolean' },
    explanationsAccurate: { type: 'boolean' },
    languageNatural: { type: 'boolean' },
    issues: { type: 'array', items: { type: 'string' } },
    approved: { type: 'boolean' },
  },
  required: [
    'solvedAnswers',
    'hasMultipleValidAnswers',
    'distractorsLogical',
    'explanationsAccurate',
    'languageNatural',
    'issues',
    'approved',
  ],
};
