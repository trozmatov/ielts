import { describe, expect, it } from 'vitest';
import {
  computeDiscrimination,
  evaluateCalibration,
  type AttemptSample,
} from '@ielts/shared';

function makeSamples(
  count: number,
  highScore: number,
  lowScore: number
): AttemptSample[] {
  const samples: AttemptSample[] = [];
  for (let i = 0; i < count; i++) {
    const isStrong = i < count / 2;
    samples.push({
      userOverallBand: isStrong ? 7.5 : 5.0,
      scoreRatio: isStrong ? highScore : lowScore,
      timeSec: 120,
    });
  }
  return samples;
}

describe('Content Self-Calibration System', () => {
  it('computes positive discrimination when strong learners outperform weak learners', () => {
    const samples = makeSamples(10, 0.9, 0.3);
    expect(computeDiscrimination(samples)).toBeGreaterThan(0.5);
  });

  it('keeps status unchanged before 30 attempts', () => {
    const res = evaluateCalibration({
      currentBand: 6.5,
      currentStatus: 'BETA',
      openReportsCount: 0,
      samples: makeSamples(12, 0.8, 0.4),
    });
    expect(res.nextStatus).toBe('BETA');
    expect(res.nextBand).toBe(6.5);
    expect(res.reason).toBe('INSUFFICIENT_ATTEMPTS');
  });

  it('promotes BETA to ACTIVE when 30+ attempts have good discrimination', () => {
    const res = evaluateCalibration({
      currentBand: 6.5,
      currentStatus: 'BETA',
      openReportsCount: 0,
      samples: makeSamples(32, 0.85, 0.45),
    });
    expect(res.nextStatus).toBe('ACTIVE');
    expect(res.nextBand).toBe(6.5);
    expect(res.shouldRevalidate).toBe(false);
  });

  it('retires item on negative discrimination after 30+ attempts', () => {
    const res = evaluateCalibration({
      currentBand: 6.5,
      currentStatus: 'ACTIVE',
      openReportsCount: 0,
      samples: makeSamples(32, 0.25, 0.85),
    });
    expect(res.nextStatus).toBe('RETIRED');
    expect(res.shouldRevalidate).toBe(true);
    expect(res.reason).toBe('NEGATIVE_DISCRIMINATION');
  });

  it('adjusts band down when too easy (>85%) and up when too hard (<35%)', () => {
    const tooEasy = evaluateCalibration({
      currentBand: 7.0,
      currentStatus: 'BETA',
      openReportsCount: 0,
      samples: makeSamples(30, 0.95, 0.8),
    });
    expect(tooEasy.nextBand).toBe(6.5);

    const tooHard = evaluateCalibration({
      currentBand: 6.0,
      currentStatus: 'BETA',
      openReportsCount: 0,
      samples: makeSamples(30, 0.4, 0.2),
    });
    expect(tooHard.nextBand).toBe(6.5);
  });

  it('immediately retires an item with 3+ open reports', () => {
    const res = evaluateCalibration({
      currentBand: 6.5,
      currentStatus: 'ACTIVE',
      openReportsCount: 3,
      samples: makeSamples(10, 0.8, 0.5),
    });
    expect(res.nextStatus).toBe('RETIRED');
    expect(res.shouldRevalidate).toBe(true);
  });
});
