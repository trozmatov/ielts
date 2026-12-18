export interface Sm2State {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface Sm2Result extends Sm2State {
  nextReviewAt: Date;
}

/**
 * Standart SM-2 Spaced Repetition algoritmi:
 * - quality < 3: qayta boshlanadi (repetitions = 0, interval = 1 kun)
 * - quality >= 3: 1 kun -> 6 kun -> round(interval * EF)
 * - easeFactor kamida 1.3 bo'lib qoladi
 */
export function calculateSm2Next(
  current: Sm2State,
  quality: number,
  now: Date = new Date()
): Sm2Result {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { easeFactor, intervalDays, repetitions } = current;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
  }

  const efDelta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  easeFactor = Number(Math.max(1.3, easeFactor + efDelta).toFixed(2));

  const nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000);

  return {
    easeFactor,
    intervalDays,
    repetitions,
    nextReviewAt,
  };
}
