import { prisma } from '@ielts/db';
import type {
  ListeningContentPayload,
  ReadingContentPayload,
} from '@ielts/shared';

export interface AutomatedCheckResult {
  passed: boolean;
  errors: string[];
  metrics: {
    wordCount: number;
    questionCount: number;
    fleschKincaidGrade: number;
  };
}

const BANNED_CONTENT_PATTERNS = [
  /\bcambridge\s+ielts\b/i,
  /\bofficial\s+cambridge\s+guide\b/i,
  /\bbritish\s+council\s+practice\s+test\b/i,
  /\b(suicide|self-harm|bomb-making|terrorism\s+tutorial|explicit\s+sexual)\b/i,
];

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function estimateSyllablesInWord(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!cleaned) return 1;
  if (cleaned.length <= 3) return 1;
  const vowelGroups = cleaned
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '')
    .match(/[aeiouy]{1,2}/g);
  return Math.max(1, vowelGroups?.length ?? 1);
}

export function computeReadabilityGrade(text: string): number {
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0 || sentences.length === 0) return 0;

  const totalSyllables = words.reduce(
    (sum, word) => sum + estimateSyllablesInWord(word),
    0
  );

  const avgSentenceLength = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  const grade = 0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;
  return Number(Math.max(1, Math.min(18, grade)).toFixed(2));
}

export function extractFullText(
  skill: 'READING' | 'LISTENING',
  payload: ReadingContentPayload | ListeningContentPayload
): string {
  if (skill === 'READING') {
    const r = payload as ReadingContentPayload;
    return r.paragraphs.map((p) => p.text).join('\n');
  }
  const l = payload as ListeningContentPayload;
  return l.script.map((s) => s.text).join('\n');
}

export function normalizeTextForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[“”"'`.,!?;:()[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkReadabilityForBand(
  skill: 'READING' | 'LISTENING',
  grade: number,
  band: number
): string | null {
  if (skill === 'LISTENING') {
    // Spoken transcripts naturally have lower FK grade than academic prose
    if (grade < 3 || grade > 15) {
      return `Listening skript murakkabligi chegaradan tashqarida (FK grade: ${grade})`;
    }
    return null;
  }

  // Reading Academic: Band 4.5-5.5 -> ~5.5..14.5, Band 6.0-6.5 -> ~7..16.5, Band 7.0+ -> ~8.5..18
  const minGrade = band >= 7.0 ? 8.5 : band >= 6.0 ? 7.0 : 5.5;
  const maxGrade = band >= 7.0 ? 18.0 : band >= 6.0 ? 16.5 : 14.5;

  if (grade < minGrade || grade > maxGrade) {
    return `Matn murakkabligi (FK grade ${grade}) Band ${band} talabiga (${minGrade}–${maxGrade}) mos emas`;
  }
  return null;
}

export function checkGapFillIntegrity(
  fullText: string,
  payload: ReadingContentPayload | ListeningContentPayload
): string[] {
  const errors: string[] = [];
  const gapTypes = new Set(['sentence_completion', 'form_completion', 'dictation']);
  if (!gapTypes.has(payload.type)) return errors;

  const normalizedSource = normalizeTextForMatch(fullText);

  for (const q of payload.questions) {
    const answerWords = countWords(q.correctAnswer);
    const limit = q.wordLimit ?? 3;

    if (answerWords === 0 || answerWords > limit) {
      errors.push(
        `Savol ${q.id}: javob "${q.correctAnswer}" so'z limiti (${limit}) ni buzgan (${answerWords} so'z)`
      );
    }

    const normalizedAnswer = normalizeTextForMatch(q.correctAnswer);
    if (!normalizedSource.includes(normalizedAnswer)) {
      errors.push(
        `Savol ${q.id}: gap-fill javobi "${q.correctAnswer}" matn/skript ichida aynan topilmadi`
      );
    }
  }

  return errors;
}

export function checkSafetyAndOriginality(fullText: string): string[] {
  const errors: string[] = [];
  for (const pattern of BANNED_CONTENT_PATTERNS) {
    if (pattern.test(fullText)) {
      errors.push(`Taqiqlangan yoki mualliflik huquqiga oid ibora aniqlandi: ${pattern.source}`);
    }
  }
  return errors;
}

export function runAutomatedChecks(
  skill: 'READING' | 'LISTENING',
  payload: ReadingContentPayload | ListeningContentPayload
): AutomatedCheckResult {
  const errors: string[] = [];
  const fullText = extractFullText(skill, payload);
  const wordCount = countWords(fullText);
  const questionCount = payload.questions.length;
  const fleschKincaidGrade = computeReadabilityGrade(fullText);

  if (skill === 'READING') {
    if (wordCount < 150 || wordCount > 650) {
      errors.push(`Reading matn so'z soni noto'g'ri: ${wordCount} (150–650 oralig'ida bo'lishi kerak)`);
    }
  } else {
    if (wordCount < 90 || wordCount > 450) {
      errors.push(`Listening skript so'z soni noto'g'ri: ${wordCount} (90–450 oralig'ida bo'lishi kerak)`);
    }
  }

  if (questionCount < 3 || questionCount > 6) {
    errors.push(`Savollar soni noto'g'ri: ${questionCount}`);
  }

  const readabilityError = checkReadabilityForBand(skill, fleschKincaidGrade, payload.band);
  if (readabilityError) {
    errors.push(readabilityError);
  }

  errors.push(...checkGapFillIntegrity(fullText, payload));
  errors.push(...checkSafetyAndOriginality(`${payload.title}\n${fullText}`));

  if (skill === 'LISTENING') {
    const l = payload as ListeningContentPayload;
    const speakerNames = new Set(l.speakers.map((s) => s.name));
    for (const turn of l.script) {
      if (!speakerNames.has(turn.speaker)) {
        errors.push(`Skriptdagi spiker "${turn.speaker}" speakers ro'yxatida yo'q`);
      }
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    metrics: {
      wordCount,
      questionCount,
      fleschKincaidGrade,
    },
  };
}

export async function checkVectorDuplicate(
  embedding: number[],
  threshold = 0.9
): Promise<{ isDuplicate: boolean; maxSimilarity: number; similarItemId: string | null }> {
  const vectorLiteral = `[${embedding.join(',')}]`;

  const rows = await prisma.$queryRaw<
    Array<{ id: string; similarity: number }>
  >`
    SELECT id, 1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
    FROM content_items
    WHERE embedding IS NOT NULL
      AND status != 'RETIRED'
    ORDER BY embedding <=> ${vectorLiteral}::vector ASC
    LIMIT 1
  `;

  const top = rows[0];
  if (!top) {
    return { isDuplicate: false, maxSimilarity: 0, similarItemId: null };
  }

  return {
    isDuplicate: top.similarity > threshold,
    maxSimilarity: Number(top.similarity.toFixed(4)),
    similarItemId: top.id,
  };
}
