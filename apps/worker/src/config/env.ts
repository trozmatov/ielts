import 'dotenv/config';
import { z } from 'zod';

const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL_GENERATOR: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_MODEL_VALIDATOR: z.string().default('gemini-4-neon'),
  GEMINI_MODEL_TTS: z.string().default('gemini-3.8-flash-tts'),
  GEMINI_MODEL_TTS_LITE: z.string().default('gemini-3.8-flash-lite-tts'),
  GEMINI_MODEL_TRANSCRIBE: z.string().default('gemini-3.5-transcribe'),
  GEMINI_EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
  DAILY_AI_BUDGET_USD: z.coerce.number().positive().default(5),
  MIN_POOL_PER_BUCKET: z.coerce.number().int().positive().default(20),
  LOCAL_STORAGE_DIR: z.string().default('./storage'),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('auto'),
  S3_BUCKET: z.string().default('ielts-media'),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
});

export const workerEnv = workerEnvSchema.parse(process.env);
