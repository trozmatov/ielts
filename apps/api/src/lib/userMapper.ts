import type { User } from '@ielts/db';
import {
  estimatedBandsSchema,
  userSettingsSchema,
  type PublicUser,
} from '@ielts/shared';

export function toPublicUser(user: User): PublicUser {
  const parsedSettings = userSettingsSchema.safeParse(user.settings);
  const parsedBands = user.estimatedBands
    ? estimatedBandsSchema.safeParse(user.estimatedBands)
    : null;

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    targetBand: user.targetBand,
    examDate: user.examDate ? user.examDate.toISOString() : null,
    dailyMinutes: user.dailyMinutes,
    interests: user.interests,
    onboardingCompleted: user.onboardingCompleted,
    estimatedBands: parsedBands?.success ? parsedBands.data : null,
    xp: user.xp,
    level: user.level,
    settings: parsedSettings.success
      ? parsedSettings.data
      : { darkMode: false, largeFont: false, liteMode: false },
    createdAt: user.createdAt.toISOString(),
  };
}
