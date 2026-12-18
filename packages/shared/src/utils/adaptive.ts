import { roundToIeltsBand } from './band.js';

export function nextAdaptiveBand(currentBand: number, isCorrect: boolean): number {
  const delta = isCorrect ? 0.5 : -0.5;
  const next = currentBand + delta;
  return Math.max(4.0, Math.min(8.5, Math.round(next * 2) / 2));
}

export function pickNextAdaptiveQuestion<T extends { id: string; band: number }>(
  bank: T[],
  targetBand: number,
  answeredIds: Set<string>
): T | null {
  const remaining = bank.filter((q) => !answeredIds.has(q.id));
  if (remaining.length === 0) return null;

  let best = remaining[0]!;
  let bestDiff = Math.abs(best.band - targetBand);

  for (const q of remaining) {
    const diff = Math.abs(q.band - targetBand);
    if (diff < bestDiff) {
      best = q;
      bestDiff = diff;
    }
  }

  return best;
}

export function scoreAdaptiveGrammarVocab(
  history: Array<{ band: number; isCorrect: boolean }>
): number {
  if (history.length === 0) return 4.5;

  let weightedSum = 0;
  let weightTotal = 0;

  history.forEach((entry, index) => {
    // Keyingi savollar ko'proq og'irlikka ega (adaptiv konvergensiya)
    const recencyWeight = 1 + index * 0.15;
    const effectiveScore = entry.isCorrect ? entry.band + 0.25 : entry.band - 0.5;
    weightedSum += effectiveScore * recencyWeight;
    weightTotal += recencyWeight;
  });

  const avg = weightedSum / Math.max(1, weightTotal);
  return Math.max(4.0, Math.min(8.5, roundToIeltsBand(avg)));
}
