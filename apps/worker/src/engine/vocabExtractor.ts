import { prisma } from '@ielts/db';
import type { ExtractedVocabItem } from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { synthesizeSingleWordAudio } from '../lib/gemini.js';
import { uploadAudioBuffer } from '../lib/storage.js';

function slugifyWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
}

export async function extractAndSaveVocabCards(params: {
  items: ExtractedVocabItem[];
  topic: string;
  sourceContentId: string;
  jobId: string;
  synthesizeAudio?: boolean;
}): Promise<number> {
  let savedCount = 0;

  for (const item of params.items) {
    const normalizedWord = item.word.trim().toLowerCase();
    if (!normalizedWord) continue;

    let audioKey: string | null = null;
    if (params.synthesizeAudio) {
      try {
        const tts = await synthesizeSingleWordAudio({ text: item.word });
        audioKey = `vocab/${slugifyWord(normalizedWord)}.wav`;
        await uploadAudioBuffer(audioKey, tts.buffer, tts.mimeType);
        await recordCost({
          service: 'tts',
          model: workerEnv.GEMINI_MODEL_TTS_LITE,
          jobId: params.jobId,
          characters: tts.characters,
        });
      } catch {
        audioKey = null;
      }
    }

    await prisma.vocabCard.upsert({
      where: {
        word_topic: {
          word: normalizedWord,
          topic: params.topic,
        },
      },
      update: {
        ipa: item.ipa ?? null,
        partOfSpeech: item.partOfSpeech,
        cefr: item.cefr,
        definitionEn: item.definitionEn,
        translationUz: item.translationUz,
        exampleEn: item.exampleEn,
        collocations: item.collocations,
        ...(audioKey ? { audioKey } : {}),
      },
      create: {
        word: normalizedWord,
        ipa: item.ipa ?? null,
        partOfSpeech: item.partOfSpeech,
        topic: params.topic,
        cefr: item.cefr,
        definitionEn: item.definitionEn,
        translationUz: item.translationUz,
        exampleEn: item.exampleEn,
        collocations: item.collocations,
        audioKey,
        sourceContentId: params.sourceContentId,
      },
    });

    savedCount += 1;
  }

  return savedCount;
}
