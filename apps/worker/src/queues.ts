import type { JobsOptions } from 'bullmq';

export const QUEUE_NAMES = {
  CONTENT_GENERATION: 'content-generation',
  TTS_MEDIA: 'tts-media',
  AI_GRADING: 'ai-grading',
} as const;

export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 5_000,
  },
  removeOnComplete: {
    count: 200,
    age: 60 * 60 * 24,
  },
  removeOnFail: {
    count: 500,
  },
};
