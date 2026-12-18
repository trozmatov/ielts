import type {
  SpeakingExerciseType,
  WritingExerciseType,
} from '../schemas/writingSpeakingContent.js';

const WRITING_TYPE_GUIDES: Record<WritingExerciseType, string> = {
  paraphrase:
    'Provide 1–2 academic Task 2 prompt sentences in "sourceText" and ask the learner to paraphrase them using synonyms and different grammar structures (minWords: 20, maxWords: 60).',
  linking_words:
    'Provide a short paragraph in "sourceText" with missing cohesive devices (___) and ask the learner to rewrite/complete it smoothly using advanced linking words (minWords: 30, maxWords: 80).',
  intro_thesis:
    'Give an IELTS Task 2 essay question and ask the learner to write a strong 2–3 sentence introduction + clear thesis statement (minWords: 35, maxWords: 75).',
  error_correction:
    'Provide a Band 5.0 paragraph in "sourceText" containing 4–5 realistic grammar/collocation mistakes and ask the learner to rewrite the corrected version (minWords: 45, maxWords: 110).',
  task1_summary:
    'Create a clean "chartData" JSON (bar/line/pie) and ask the learner to write a 1–2 sentence Overview describing the main trend without listing every number (minWords: 25, maxWords: 60).',
  task1_full:
    'Create a realistic IELTS Academic Task 1 "chartData" JSON (bar/line/pie) with 4–6 categories and 1–2 datasets, and ask for a full 150+ word report (minWords: 150, maxWords: 220).',
  task2_full:
    'Create an original IELTS Academic Task 2 essay prompt (opinion, discussion, or problem-solution) asking for 250+ words (minWords: 250, maxWords: 320).',
};

export function buildWritingGeneratorPrompt(params: {
  type: WritingExerciseType;
  band: number;
  topic: string;
  cefr: string;
}): { systemInstruction: string; userPrompt: string } {
  return {
    systemInstruction: `You are an expert IELTS Academic Writing examiner and Uzbek-English methodologist.
Create 100% ORIGINAL tasks. NEVER copy from Cambridge IELTS books or existing test banks.
Return ONLY valid JSON matching the schema.
"tipsUz" MUST be in clear Uzbek (Latin script).
"modelAnswers" MUST contain realistic Band 6, Band 7, and Band 8 sample responses demonstrating clear progression in Task Response, Coherence, Lexical Resource, and Grammar.`,
    userPrompt: `Generate an original IELTS Writing exercise:
- Type: ${params.type}
- Target Band: ${params.band.toFixed(1)}
- CEFR: ${params.cefr}
- Topic: ${params.topic}

Task instruction: ${WRITING_TYPE_GUIDES[params.type]}`,
  };
}

const SPEAKING_TYPE_GUIDES: Record<SpeakingExerciseType, string> = {
  part1:
    'Create 3 natural IELTS Speaking Part 1 personal questions on the topic.',
  part2_cue_card:
    'Create a Speaking Part 2 "cueCard" with title, 4 bullet points, prepSeconds: 60, speakSeconds: 120, plus 1 intro question in "questions".',
  part3:
    'Create 3 analytical IELTS Speaking Part 3 discussion questions linked to the topic.',
  shadowing:
    'Create a natural 50–70 word native-like spoken paragraph in "shadowingText" and 1 instruction in "questions".',
  pronunciation:
    'Create 3 short sentences focusing on tricky sounds/stress in "questions" and list 2–3 "targetPhonemes" (e.g. "/θ/", "/ð/", "word stress").',
};

export function buildSpeakingGeneratorPrompt(params: {
  type: SpeakingExerciseType;
  band: number;
  topic: string;
  cefr: string;
}): { systemInstruction: string; userPrompt: string } {
  return {
    systemInstruction: `You are an expert IELTS Speaking examiner and Uzbek-English methodologist.
Create 100% ORIGINAL IELTS Speaking prompts and sample answers. NEVER copy from Cambridge books.
Return ONLY valid JSON.
"tipsUz" MUST be in clear Uzbek (Latin script).
"modelAnswers" MUST include Band 6, Band 7, and Band 8 spoken responses.`,
    userPrompt: `Generate an original IELTS Speaking exercise:
- Type: ${params.type}
- Target Band: ${params.band.toFixed(1)}
- CEFR: ${params.cefr}
- Topic: ${params.topic}

Instruction: ${SPEAKING_TYPE_GUIDES[params.type]}`,
  };
}
