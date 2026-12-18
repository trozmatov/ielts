export interface BlindValidationQuestionView {
  id: string;
  order: number;
  prompt: string;
  wordLimit?: number;
  options?: Array<{ id: string; text: string }>;
  explanationUz: string;
}

export function buildBlindValidatorPrompt(params: {
  skill: 'READING' | 'LISTENING';
  type: string;
  band: number;
  title: string;
  passageOrScript: string;
  extraContext?: string;
  questions: BlindValidationQuestionView[];
}): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are a strict, independent IELTS Academic Quality Assurance Examiner.
You will receive an exercise WITHOUT the answer key.
Your job:
1. Solve every question independently based ONLY on the provided passage/transcript.
2. Check if any question has multiple valid interpretations (hasMultipleValidAnswers).
3. Check if MCQ/heading distractors are logical and fair (distractorsLogical).
4. Check if the Uzbek explanations ("explanationUz") accurately explain the true answer without misleading the student (explanationsAccurate).
5. Check if the English sounds 100% natural, coherent, and free of awkward AI phrasing (languageNatural).
Set "approved": true ONLY if every question has a single unambiguous answer, distractors are logical, Uzbek explanations are accurate, and English is natural.`;

  const userPrompt = `Skill: ${params.skill}
Type: ${params.type}
Target Band: ${params.band.toFixed(1)}
Title: ${params.title}

--- PASSAGE / TRANSCRIPT ---
${params.passageOrScript}
${params.extraContext ? `\n--- EXTRA CONTEXT ---\n${params.extraContext}` : ''}

--- QUESTIONS (NO ANSWER KEY PROVIDED) ---
${JSON.stringify(params.questions, null, 2)}

Solve all questions strictly by questionId ("q1", "q2", ...). If wordLimit is specified, strictly obey it in your answer.`;

  return { systemInstruction, userPrompt };
}
