import {
  VALIDATOR_JSON_SCHEMA,
  buildBlindValidatorPrompt,
  validatorResultSchema,
  type ListeningContentPayload,
  type ReadingContentPayload,
  type ValidatorResult,
} from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { generateStructuredJson } from '../lib/gemini.js';
import { extractFullText, normalizeTextForMatch } from './checks.js';

export interface BlindValidationOutcome {
  passed: boolean;
  mismatches: string[];
  validatorResult: ValidatorResult;
  costUsd: number;
}

export function answersMatch(expected: string, actual: string): boolean {
  const normExpected = normalizeTextForMatch(expected);
  const normActual = normalizeTextForMatch(actual);
  if (normExpected === normActual) return true;

  // Handle minor singular/article equivalence only when exact match differs by leading 'a '/'the '
  const stripArticle = (s: string) => s.replace(/^(a|an|the)\s+/i, '').trim();
  return stripArticle(normExpected) === stripArticle(normActual);
}

export function evaluateBlindValidation(
  payload: ReadingContentPayload | ListeningContentPayload,
  result: ValidatorResult
): { passed: boolean; mismatches: string[] } {
  const mismatches: string[] = [];
  const solvedMap = new Map(result.solvedAnswers.map((s) => [s.questionId, s]));

  for (const q of payload.questions) {
    const solved = solvedMap.get(q.id);
    if (!solved) {
      mismatches.push(`Savol ${q.id} validator tomonidan yechilmadi`);
      continue;
    }
    if (!answersMatch(q.correctAnswer, solved.answer)) {
      mismatches.push(
        `Savol ${q.id}: kalit "${q.correctAnswer}" != validator "${solved.answer}"`
      );
    }
  }

  if (result.hasMultipleValidAnswers) {
    mismatches.push('Bir nechta to‘g‘ri javob ehtimoli aniqlandi');
  }
  if (!result.distractorsLogical) {
    mismatches.push('Distraktorlar mantiqiy emas');
  }
  if (!result.explanationsAccurate) {
    mismatches.push('O‘zbekcha izoh to‘g‘ri javobga mos emas');
  }
  if (!result.languageNatural) {
    mismatches.push('Ingliz tili tabiiy emas');
  }
  if (!result.approved) {
    mismatches.push(...result.issues);
  }

  return {
    passed: mismatches.length === 0,
    mismatches,
  };
}

export async function validateContentBlind(params: {
  jobId: string;
  skill: 'READING' | 'LISTENING';
  payload: ReadingContentPayload | ListeningContentPayload;
}): Promise<BlindValidationOutcome> {
  const { payload, skill } = params;
  const passageOrScript = extractFullText(skill, payload);

  let extraContext = '';
  if (skill === 'READING' && payload.type === 'matching_headings') {
    extraContext = `Headings list:\n${JSON.stringify(payload.headings)}`;
  } else if (skill === 'LISTENING' && payload.type === 'map_labelling') {
    extraContext = `Map landmarks & points:\n${JSON.stringify(payload.mapData)}`;
  }

  const prompt = buildBlindValidatorPrompt({
    skill,
    type: payload.type,
    band: payload.band,
    title: payload.title,
    passageOrScript,
    extraContext: extraContext || undefined,
    questions: payload.questions.map((q) => ({
      id: q.id,
      order: q.order,
      prompt: q.prompt,
      wordLimit: q.wordLimit,
      options: q.options,
      explanationUz: q.explanationUz,
    })),
  });

  const genResult = await generateStructuredJson({
    model: workerEnv.GEMINI_MODEL_VALIDATOR,
    systemInstruction: prompt.systemInstruction,
    userPrompt: prompt.userPrompt,
    schema: VALIDATOR_JSON_SCHEMA,
  });

  const validatorResult = validatorResultSchema.parse(JSON.parse(genResult.text));

  const costUsd = await recordCost({
    service: 'validator',
    model: workerEnv.GEMINI_MODEL_VALIDATOR,
    jobId: params.jobId,
    tokensIn: genResult.tokensIn,
    tokensOut: genResult.tokensOut,
  });

  const evalResult = evaluateBlindValidation(payload, validatorResult);

  return {
    passed: evalResult.passed,
    mismatches: evalResult.mismatches,
    validatorResult,
    costUsd,
  };
}
