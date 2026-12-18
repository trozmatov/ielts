import type { ListeningAccent, ListeningExerciseType } from '../schemas/listeningContent.js';

export interface ListeningPromptParams {
  type: ListeningExerciseType;
  band: number;
  topic: string;
  accent: ListeningAccent;
  cefr: string;
}

const LISTENING_TYPE_INSTRUCTIONS: Record<ListeningExerciseType, string> = {
  form_completion: `Exercise type: FORM / NOTE COMPLETION (form_completion).
- Create a realistic everyday or academic dialogue (2 speakers, e.g. student + receptionist/coordinator).
- Include natural IELTS distractors (speaker corrects a date, price, spelling, or room number).
- Set "formTitle" (e.g. "Campus Sports Club Registration").
- Create 4 questions with "_____" in prompt and wordLimit: 2.
- CRITICAL: Each correctAnswer MUST appear VERBATIM (exact continuous substring, ignoring case) in the spoken script text and contain at most 2 words/numbers.`,

  mcq: `Exercise type: MULTIPLE CHOICE (mcq).
- Create a dialogue or academic discussion (2 speakers) with realistic distractors where speakers consider and reject wrong options before agreeing on the final answer.
- Create 4 MCQ questions, each with 3 or 4 options (id "A", "B", "C", "D").
- correctAnswer MUST be "A", "B", "C", or "D".`,

  map_labelling: `Exercise type: MAP LABELLING (map_labelling).
- Create a guided tour or campus/museum/park orientation monologue or dialogue (1 or 2 speakers) giving clear spatial directions (north/south/entrance/opposite/next to/past).
- Populate "mapData" on a 400x300 canvas:
  - 4 to 6 landmarks with non-overlapping {label, x, y, w, h} rectangles (including "Main Entrance" or "Reception" as anchor).
  - 5 to 6 candidate points labeled "A", "B", "C", "D", "E" (and optionally "F") at distinct {x, y} positions inside 30..370 x 30..270.
- Create 4 questions: prompt = target facility name (e.g. "Bike Shed", "Media Lab"), options = [{"id":"A","text":"Location A"}, ...], correctAnswer = exact point label ("A".."F") matching the audio directions.`,

  dictation: `Exercise type: DICTATION (dictation).
- Create a focused monologue or short dialogue (4 to 6 turns) at natural academic speed.
- Create 4 short gap-fill dictation questions OR exact short phrase transcription items where prompt gives the context sentence with "_____" and wordLimit: 3.
- CRITICAL: Each correctAnswer MUST appear VERBATIM in the script text and be 1 to 3 words long.`,
};

export function buildListeningGeneratorPrompt(params: ListeningPromptParams): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are a senior IELTS Listening test author and Uzbek-English bilingual methodologist.
CRITICAL COPYRIGHT & ORIGINALITY RULE:
- Create 100% ORIGINAL IELTS Listening scripts and questions.
- NEVER copy or adapt material from Cambridge IELTS books or existing official/unofficial test banks.
- Output ONLY valid JSON matching the requested schema.
- Scripts must sound like natural spoken ${params.accent} English suitable for Band ${params.band.toFixed(1)} (CEFR ${params.cefr}).
- ONLY "explanationUz" and "translationUz" MUST be written in clear, natural Uzbek (Latin script).`;

  const userPrompt = `Generate an original IELTS Listening micro-lesson.
Parameters:
- Type: ${params.type}
- Target Band: ${params.band.toFixed(1)}
- Target CEFR: ${params.cefr}
- Topic: ${params.topic}
- Accent: ${params.accent}
- Total spoken script length: ~140–240 words across natural turns.
- Speaker names in "script[].speaker" MUST match "speakers[].name" exactly.

${LISTENING_TYPE_INSTRUCTIONS[params.type]}

Also extract 2 to 4 useful spoken/academic expressions into "extractedVocab" with Uzbek translations.
Ensure question IDs are "q1", "q2", "q3", ... and order is 1, 2, 3, ...`;

  return { systemInstruction, userPrompt };
}
