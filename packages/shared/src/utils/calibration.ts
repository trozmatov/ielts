export interface AttemptSample {
  scoreRatio: number; // 0..1
  timeSec: number;
  userOverallBand: number;
}

export interface CalibrationEvaluation {
  attemptsCount: number;
  correctCount: number;
  correctRate: number;
  avgTimeSec: number;
  discrimination: number;
  nextBand: number;
  nextStatus: 'BETA' | 'ACTIVE' | 'RETIRED';
  shouldRevalidate: boolean;
  reason: string;
}

/**
 * Yuqori 27% (kuchli) va quyi 27% (zaif) o'quvchilar natijasi farqi (discrimination index).
 */
export function computeDiscrimination(samples: AttemptSample[]): number {
  if (samples.length < 4) return 0;

  const sorted = [...samples].sort((a, b) => b.userOverallBand - a.userOverallBand);
  const groupSize = Math.max(1, Math.floor(sorted.length * 0.27));
  const upper = sorted.slice(0, groupSize);
  const lower = sorted.slice(sorted.length - groupSize);

  const upperAvg = upper.reduce((s, x) => s + x.scoreRatio, 0) / upper.length;
  const lowerAvg = lower.reduce((s, x) => s + x.scoreRatio, 0) / lower.length;

  return Number((upperAvg - lowerAvg).toFixed(3));
}

export function evaluateCalibration(params: {
  currentBand: number;
  currentStatus: 'BETA' | 'ACTIVE' | 'RETIRED';
  openReportsCount: number;
  samples: AttemptSample[];
}): CalibrationEvaluation {
  const attemptsCount = params.samples.length;
  const correctCount = params.samples.filter((s) => s.scoreRatio >= 0.6).length;
  const correctRate =
    attemptsCount > 0
      ? Number(
          (
            params.samples.reduce((sum, s) => sum + s.scoreRatio, 0) /
            attemptsCount
          ).toFixed(3)
        )
      : 0;
  const avgTimeSec =
    attemptsCount > 0
      ? Number(
          (
            params.samples.reduce((sum, s) => sum + s.timeSec, 0) /
            attemptsCount
          ).toFixed(1)
        )
      : 0;

  const discrimination = computeDiscrimination(params.samples);

  if (params.openReportsCount >= 3) {
    return {
      attemptsCount,
      correctCount,
      correctRate,
      avgTimeSec,
      discrimination,
      nextBand: params.currentBand,
      nextStatus: 'RETIRED',
      shouldRevalidate: true,
      reason: 'THREE_OR_MORE_REPORTS',
    };
  }

  if (attemptsCount < 30) {
    return {
      attemptsCount,
      correctCount,
      correctRate,
      avgTimeSec,
      discrimination,
      nextBand: params.currentBand,
      nextStatus: params.currentStatus,
      shouldRevalidate: false,
      reason: 'INSUFFICIENT_ATTEMPTS',
    };
  }

  // 30+ urinishdan keyin discrimination manfiy bo'lsa (kuchlilar ko'proq xato qilsa)
  if (discrimination < 0) {
    return {
      attemptsCount,
      correctCount,
      correctRate,
      avgTimeSec,
      discrimination,
      nextBand: params.currentBand,
      nextStatus: 'RETIRED',
      shouldRevalidate: true,
      reason: 'NEGATIVE_DISCRIMINATION',
    };
  }

  let nextBand = params.currentBand;
  if (correctRate > 0.85) {
    nextBand = Math.max(4.0, Number((params.currentBand - 0.5).toFixed(1)));
  } else if (correctRate < 0.35) {
    nextBand = Math.min(8.5, Number((params.currentBand + 0.5).toFixed(1)));
  }

  const nextStatus =
    discrimination >= 0.15 && params.openReportsCount < 3
      ? 'ACTIVE'
      : params.currentStatus;

  return {
    attemptsCount,
    correctCount,
    correctRate,
    avgTimeSec,
    discrimination,
    nextBand,
    nextStatus,
    shouldRevalidate: false,
    reason: nextStatus === 'ACTIVE' ? 'CALIBRATED_ACTIVE' : 'STATS_UPDATED',
  };
}
