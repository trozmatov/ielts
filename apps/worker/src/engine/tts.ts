import type { ListeningAccent, ListeningContentPayload } from '@ielts/shared';
import { workerEnv } from '../config/env.js';
import { recordCost } from '../lib/costTracker.js';
import { synthesizeMultiSpeakerAudio } from '../lib/gemini.js';
import { uploadAudioBuffer } from '../lib/storage.js';

const MALE_VOICES = ['Puck', 'Charon', 'Fenrir', 'Orus'] as const;
const FEMALE_VOICES = ['Kore', 'Aoede', 'Leda', 'Zephyr'] as const;

const ACCENT_STYLE_PREFIX: Record<ListeningAccent, string> = {
  british: 'Standard British English accent',
  australian: 'Natural Australian English accent',
  american: 'Clear General American English accent',
};

export function assignSpeakerVoices(payload: ListeningContentPayload): Array<{
  speaker: string;
  voice: string;
  accentStyle: string;
}> {
  let maleIdx = 0;
  let femaleIdx = 0;

  return payload.speakers.map((sp) => {
    const voice =
      sp.gender === 'male'
        ? MALE_VOICES[maleIdx++ % MALE_VOICES.length]!
        : FEMALE_VOICES[femaleIdx++ % FEMALE_VOICES.length]!;

    return {
      speaker: sp.name,
      voice,
      accentStyle: ACCENT_STYLE_PREFIX[sp.accent],
    };
  });
}

export async function generateListeningAudio(params: {
  jobId: string;
  payload: ListeningContentPayload;
}): Promise<{ audioKey: string; costUsd: number }> {
  const speakerConfigs = assignSpeakerVoices(params.payload);
  const styleBySpeaker = new Map(
    speakerConfigs.map((c) => [c.speaker, c.accentStyle])
  );

  const turns = params.payload.script.map((turn) => ({
    speaker: turn.speaker,
    text: turn.text,
    style: `${styleBySpeaker.get(turn.speaker) ?? 'Natural English'}, ${turn.style}`,
  }));

  const ttsResult = await synthesizeMultiSpeakerAudio({
    turns,
    speakers: speakerConfigs.map((c) => ({
      speaker: c.speaker,
      voice: c.voice,
    })),
  });

  const audioKey = `listening/${params.jobId}.wav`;
  await uploadAudioBuffer(audioKey, ttsResult.buffer, ttsResult.mimeType);

  const costUsd = await recordCost({
    service: 'tts',
    model: workerEnv.GEMINI_MODEL_TTS,
    jobId: params.jobId,
    characters: ttsResult.characters,
  });

  return { audioKey, costUsd };
}
