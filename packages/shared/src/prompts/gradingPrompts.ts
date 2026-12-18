export function buildWritingGradingPrompt(params: {
  taskType: string;
  prompt: string;
  essayText: string;
  chartSummary?: string;
}): { systemInstruction: string; userPrompt: string } {
  return {
    systemInstruction: `You are a certified IELTS Academic Writing Examiner using the official IELTS Public Band Descriptors.
Grade strictly and fairly across the 4 official criteria:
- TR: Task Response (or Task Achievement for Task 1)
- CC: Coherence and Cohesion
- LR: Lexical Resource
- GRA: Grammatical Range and Accuracy

Output ONLY valid JSON matching the schema:
{
  "criterion_scores": { "TR": number, "CC": number, "LR": number, "GRA": number },
  "overall": number (rounded to nearest 0.5),
  "strengths": string[] (2-3 concrete strengths in Uzbek Latin),
  "improvements": string[] (2-3 actionable improvements in Uzbek Latin),
  "corrected_version": string (an improved Band 7.5-8.0 rewrite in English preserving the student's ideas),
  "uz_explanation": string (clear, encouraging 3-4 sentence diagnostic explanation in Uzbek Latin)
}`,
    userPrompt: `Task Type: ${params.taskType}
Prompt: ${params.prompt}
${params.chartSummary ? `Chart Data Summary: ${params.chartSummary}` : ''}

Student Response:
"""
${params.essayText}
"""`,
  };
}

export function buildSpeakingGradingPrompt(params: {
  part: string;
  prompt: string;
  transcript: string;
  durationSec: number;
}): { systemInstruction: string; userPrompt: string } {
  return {
    systemInstruction: `You are a certified IELTS Speaking Examiner using the official IELTS Public Band Descriptors.
Grade strictly across the 4 official criteria:
- FC: Fluency and Coherence
- LR: Lexical Resource
- GRA: Grammatical Range and Accuracy
- Pronunciation: Pronunciation & intelligibility (inferred from transcript rhythm/hesitations/phonemic clarity notes)

Output ONLY valid JSON matching the schema:
{
  "criterion_scores": { "FC": number, "LR": number, "GRA": number, "Pronunciation": number },
  "overall": number (rounded to nearest 0.5),
  "strengths": string[] (2-3 concrete strengths in Uzbek Latin),
  "improvements": string[] (2-3 actionable improvements in Uzbek Latin),
  "corrected_version": string (natural Band 7.5-8.0 spoken model version of the student's answer in English),
  "uz_explanation": string (clear 3-4 sentence diagnostic feedback in Uzbek Latin)
}`,
    userPrompt: `Speaking Part/Type: ${params.part}
Prompt: ${params.prompt}
Duration: ${params.durationSec} seconds

Student Transcript:
"""
${params.transcript}
"""`,
  };
}

export const GRADING_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    criterion_scores: {
      type: 'object',
      additionalProperties: { type: 'number' },
    },
    overall: { type: 'number' },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    corrected_version: { type: 'string' },
    uz_explanation: { type: 'string' },
  },
  required: [
    'criterion_scores',
    'overall',
    'strengths',
    'improvements',
    'corrected_version',
    'uz_explanation',
  ],
};
