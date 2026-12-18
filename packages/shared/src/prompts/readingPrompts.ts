import type { ReadingExerciseType } from '../schemas/readingContent.js';

export interface ReadingPromptParams {
  type: ReadingExerciseType;
  band: number;
  topic: string;
  cefr: string;
  wordCountMin?: number;
  wordCountMax?: number;
}

const TYPE_INSTRUCTIONS: Record<ReadingExerciseType, string> = {
  tfng: `Exercise type: TRUE / FALSE / NOT GIVEN (tfng).
- Create 4 questions with options:
  [{"id":"TRUE","text":"TRUE"},{"id":"FALSE","text":"FALSE"},{"id":"NOT_GIVEN","text":"NOT GIVEN"}].
- Ensure at least one TRUE, one FALSE, and one NOT GIVEN question.
- correctAnswer MUST be exactly "TRUE", "FALSE", or "NOT_GIVEN".
- For NOT GIVEN, evidenceQuote must be the closest relevant sentence in the passage showing why the specific claim is neither confirmed nor contradicted.`,

  ynng: `Exercise type: YES / NO / NOT GIVEN (ynng) — author's views/claims.
- Passage MUST express clear authorial opinions/arguments on the topic.
- Create 4 questions with options:
  [{"id":"YES","text":"YES"},{"id":"NO","text":"NO"},{"id":"NOT_GIVEN","text":"NOT GIVEN"}].
- correctAnswer MUST be exactly "YES", "NO", or "NOT_GIVEN".`,

  matching_headings: `Exercise type: MATCHING HEADINGS (matching_headings).
- Write 4 or 5 paragraphs labeled "A", "B", "C", "D" (and optionally "E").
- Create a "headings" list with 6 or 7 headings labeled id "i", "ii", "iii", "iv", "v", "vi", "vii" (so there are 2 extra distractor headings).
- Create one question per paragraph: prompt = "Choose the most suitable heading for Paragraph A", options = the headings array, correctAnswer = heading id (e.g. "iii").
- Every paragraph must have a single, unambiguous main idea matching only ONE heading.`,

  sentence_completion: `Exercise type: SENTENCE COMPLETION / GAP FILL (sentence_completion).
- Create 4 sentence-completion items with "_____" marking the gap in prompt.
- Set wordLimit: 2 (meaning NO MORE THAN TWO WORDS AND/OR A NUMBER).
- CRITICAL: Each correctAnswer MUST appear VERBATIM (exact continuous substring, ignoring case) inside the passage text and MUST contain 1 or 2 words (never exceed wordLimit).
- evidenceQuote must be the exact passage sentence containing correctAnswer.`,

  skimming: `Exercise type: TIMED SKIMMING (skimming).
- Set skimTimeLimitSec between 75 and 120 seconds depending on band.
- Create 4 gist / main-idea / quick-scan multiple-choice questions (options A, B, C, D).
- correctAnswer MUST be "A", "B", "C", or "D".`,

  context_vocab: `Exercise type: VOCABULARY IN CONTEXT (context_vocab).
- Highlight/use rich academic words or phrases inside the passage.
- Create 4 MCQ questions asking what a specific word/phrase from Paragraph X means in context (options A, B, C, D).
- Distractors must be plausible other meanings of the word that do NOT fit the passage context.
- correctAnswer MUST be "A", "B", "C", or "D".`,
};

export function buildReadingGeneratorPrompt(params: ReadingPromptParams): {
  systemInstruction: string;
  userPrompt: string;
} {
  const minWords = params.wordCountMin ?? (params.band >= 7 ? 280 : 210);
  const maxWords = params.wordCountMax ?? (params.band >= 7 ? 420 : 330);

  const systemInstruction = `You are a senior IELTS Academic test developer and Uzbek-English bilingual methodologist.
CRITICAL COPYRIGHT & ORIGINALITY RULE:
- Create 100% ORIGINAL IELTS Academic content.
- NEVER copy, paraphrase, or adapt passages or questions from Cambridge IELTS books, Official Guide, British Council, IDP, or any existing published test.
- Output ONLY valid JSON matching the requested schema.
- All reading passages, questions, options, and extractedVocab definitions/examples MUST be in natural Academic English calibrated to CEFR ${params.cefr} (Target IELTS Band ${params.band.toFixed(1)}).
- ONLY "explanationUz" and "translationUz" MUST be written in clear, natural Uzbek (Latin script).`;

  const userPrompt = `Generate an original IELTS Academic Reading micro-lesson.
Parameters:
- Type: ${params.type}
- Target Band: ${params.band.toFixed(1)}
- Target CEFR: ${params.cefr}
- Topic: ${params.topic}
- Estimated time: 4–6 minutes
- Passage structure: 3 to 5 paragraphs labeled "A", "B", "C", ...
- Total passage word count: between ${minWords} and ${maxWords} words.

${TYPE_INSTRUCTIONS[params.type]}

Also extract 3 to 5 useful academic words/phrases from your passage into "extractedVocab" with IPA, partOfSpeech, cefr, definitionEn, translationUz (Uzbek Latin), exampleEn, and 2–3 natural collocations.
Ensure question IDs are "q1", "q2", "q3", ... and order is 1, 2, 3, ...`;

  return { systemInstruction, userPrompt };
}
