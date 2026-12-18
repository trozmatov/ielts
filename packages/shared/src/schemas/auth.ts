import { z } from 'zod';
import { DAILY_MINUTES_OPTIONS, TARGET_BANDS } from '../constants/ielts.js';

export const userSettingsSchema = z.object({
  darkMode: z.boolean().default(false),
  largeFont: z.boolean().default(false),
  liteMode: z.boolean().default(false),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;

export const estimatedBandsSchema = z.object({
  listening: z.number().min(0).max(9).nullable().default(null),
  reading: z.number().min(0).max(9).nullable().default(null),
  writing: z.number().min(0).max(9).nullable().default(null),
  speaking: z.number().min(0).max(9).nullable().default(null),
  overall: z.number().min(0).max(9).nullable().default(null),
});

export type EstimatedBands = z.infer<typeof estimatedBandsSchema>;

export const registerSchema = z.object({
  email: z.string().trim().email("To'g'ri email manzil kiriting").toLowerCase(),
  password: z
    .string()
    .min(8, "Parol kamida 8 ta belgidan iborat bo'lishi kerak")
    .max(72, "Parol 72 ta belgidan oshmasligi kerak"),
  name: z
    .string()
    .trim()
    .min(2, "Ism kamida 2 ta harf bo'lishi kerak")
    .max(60, "Ism 60 ta belgidan oshmasligi kerak")
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("To'g'ri email manzil kiriting").toLowerCase(),
  password: z.string().min(1, 'Parolni kiriting'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const googleAuthSchema = z.object({
  idToken: z.string().min(10, 'Google token yaroqsiz'),
});

export type GoogleAuthInput = z.infer<typeof googleAuthSchema>;

export const onboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ismingiz kamida 2 ta harf bo'lishi kerak")
    .max(60, "Ism 60 ta belgidan oshmasligi kerak"),
  targetBand: z
    .number()
    .refine(
      (val) => (TARGET_BANDS as readonly number[]).includes(val),
      'Maqsad ball 5.5 dan 8.0 gacha 0.5 qadamda tanlanishi kerak'
    ),
  examDate: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .nullable()
    .optional(),
  dailyMinutes: z
    .number()
    .refine(
      (val) => (DAILY_MINUTES_OPTIONS as readonly number[]).includes(val),
      'Kunlik vaqt 10, 20, 30 yoki 45 daqiqa bo‘lishi kerak'
    ),
  interests: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const publicUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  role: z.enum(['STUDENT', 'ADMIN']),
  name: z.string().nullable(),
  targetBand: z.number(),
  examDate: z.string().nullable(),
  dailyMinutes: z.number(),
  interests: z.array(z.string()),
  onboardingCompleted: z.boolean(),
  estimatedBands: estimatedBandsSchema.nullable(),
  xp: z.number(),
  level: z.number(),
  settings: userSettingsSchema,
  createdAt: z.string(),
});

export type PublicUser = z.infer<typeof publicUserSchema>;
