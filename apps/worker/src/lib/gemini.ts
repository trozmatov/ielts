import { GoogleGenAI } from '@google/genai';
import { workerEnv } from '../config/env.js';

export interface StructuredGenResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

export interface TtsSpeechTurn {
  speaker: string;
  text: string;
  style?: string;
}

export interface TtsSpeakerVoice {
  speaker: string;
  voice: string;
}

let standardClient: GoogleGenAI | null = null;
let betaClient: GoogleGenAI | null = null;

function requireApiKey(): string {
  if (!workerEnv.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY muhit o‘zgaruvchisi sozlanmagan');
  }
  return workerEnv.GEMINI_API_KEY;
}

export function getStandardGemini(): GoogleGenAI {
  if (!standardClient) {
    standardClient = new GoogleGenAI({ apiKey: requireApiKey() });
  }
  return standardClient;
}

export function getBetaGemini(): GoogleGenAI {
  if (!betaClient) {
    betaClient = new GoogleGenAI({
      apiKey: requireApiKey(),
      httpOptions: { apiVersion: 'v1beta', timeout: 120_000 },
    });
  }
  return betaClient;
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function extractOutputText(interaction: unknown): string | null {
  const anyRes = interaction as {
    output_text?: string | null;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (anyRes.output_text) return anyRes.output_text;
  const textParts = (anyRes.outputs ?? [])
    .filter((o) => o.type === 'text' && typeof o.text === 'string')
    .map((o) => o.text as string);
  return textParts.length > 0 ? textParts.join('') : null;
}

function extractOutputAudio(interaction: unknown): {
  data: string;
  mime_type?: string;
} | null {
  const anyRes = interaction as {
    output_audio?: { data?: string; mime_type?: string } | null;
    outputs?: Array<{ type?: string; data?: string; mime_type?: string }>;
  };
  if (anyRes.output_audio?.data) {
    return {
      data: anyRes.output_audio.data,
      mime_type: anyRes.output_audio.mime_type,
    };
  }
  const audioPart = [...(anyRes.outputs ?? [])]
    .reverse()
    .find((o) => o.type === 'audio' && typeof o.data === 'string');
  if (audioPart?.data) {
    return { data: audioPart.data, mime_type: audioPart.mime_type };
  }
  return null;
}

export async function generateStructuredJson(params: {
  model: string;
  systemInstruction: string;
  userPrompt: string;
  schema: Record<string, unknown>;
}): Promise<StructuredGenResult> {
  const ai = getStandardGemini();
  const interaction = await ai.interactions.create({
    model: params.model,
    system_instruction: params.systemInstruction,
    input: params.userPrompt,
    store: false,
    response_mime_type: 'application/json',
    response_format: params.schema,
  });

  const text = extractOutputText(interaction);
  if (!text) {
    throw new Error(`Gemini (${params.model}) bo‘sh javob qaytardi`);
  }

  const usage = (
    interaction as {
      usage?: { total_input_tokens?: number; total_output_tokens?: number };
    }
  ).usage;

  return {
    text,
    tokensIn:
      usage?.total_input_tokens ??
      estimateTokens(params.systemInstruction + params.userPrompt),
    tokensOut: usage?.total_output_tokens ?? estimateTokens(text),
  };
}

export async function embedText768(text: string): Promise<{
  values: number[];
  tokensIn: number;
}> {
  const ai = getStandardGemini();
  const response = await ai.models.embedContent({
    model: workerEnv.GEMINI_EMBEDDING_MODEL,
    contents: text,
    config: {
      outputDimensionality: 768,
    },
  });

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length !== 768) {
    throw new Error(
      `Embedding o‘lchami kutilganidek emas: ${values?.length ?? 0} (768 kerak)`
    );
  }

  return {
    values,
    tokensIn: estimateTokens(text),
  };
}

export async function synthesizeMultiSpeakerAudio(params: {
  turns: TtsSpeechTurn[];
  speakers: TtsSpeakerVoice[];
}): Promise<{ buffer: Buffer; mimeType: string; characters: number }> {
  const ai = getBetaGemini();

  const content = params.turns.map((turn) => ({
    type: 'text',
    text: turn.text,
    annotations: [
      {
        type: 'speech_metadata',
        speaker: turn.speaker,
        ...(turn.style ? { style: turn.style } : {}),
      },
    ],
  }));

  const interaction = await ai.interactions.create({
    model: workerEnv.GEMINI_MODEL_TTS,
    store: false,
    input: [
      {
        type: 'user_input',
        content,
      },
    ],
    response_modalities: ['audio'],
    generation_config: {
      speech_config: {
        speakers: params.speakers,
      },
    } as Record<string, unknown>,
  } as unknown as Parameters<typeof ai.interactions.create>[0]);

  const audio = extractOutputAudio(interaction);
  if (!audio?.data) {
    throw new Error('TTS model audio qaytarmadi');
  }

  const characters = params.turns.reduce((acc, t) => acc + t.text.length, 0);
  return {
    buffer: Buffer.from(audio.data, 'base64'),
    mimeType: audio.mime_type ?? 'audio/wav',
    characters,
  };
}

export async function synthesizeSingleWordAudio(params: {
  text: string;
  voice?: string;
}): Promise<{ buffer: Buffer; mimeType: string; characters: number }> {
  const ai = getBetaGemini();

  const interaction = await ai.interactions.create({
    model: workerEnv.GEMINI_MODEL_TTS_LITE,
    store: false,
    input: params.text,
    response_modalities: ['audio'],
    generation_config: {
      speech_config: [{ voice: params.voice ?? 'Kore' }],
    } as Record<string, unknown>,
  } as unknown as Parameters<typeof ai.interactions.create>[0]);

  const audio = extractOutputAudio(interaction);
  if (!audio?.data) {
    throw new Error('Vocab TTS model audio qaytarmadi');
  }

  return {
    buffer: Buffer.from(audio.data, 'base64'),
    mimeType: audio.mime_type ?? 'audio/wav',
    characters: params.text.length,
  };
}

export async function transcribeAudioBuffer(params: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ transcript: string; tokensIn: number; tokensOut: number }> {
  const ai = getBetaGemini();

  const interaction = await ai.interactions.create({
    model: workerEnv.GEMINI_MODEL_TRANSCRIBE,
    store: false,
    input: [
      {
        type: 'audio',
        data: params.buffer.toString('base64'),
        mime_type: params.mimeType,
      },
    ],
  } as unknown as Parameters<typeof ai.interactions.create>[0]);

  const transcript = extractOutputText(interaction)?.trim() ?? '';
  if (!transcript) {
    throw new Error('Speech-to-Text bo‘sh transkript qaytardi');
  }

  const usage = (
    interaction as {
      usage?: { total_input_tokens?: number; total_output_tokens?: number };
    }
  ).usage;
  return {
    transcript,
    tokensIn: usage?.total_input_tokens ?? Math.max(50, Math.ceil(params.buffer.length / 500)),
    tokensOut: usage?.total_output_tokens ?? estimateTokens(transcript),
  };
}
