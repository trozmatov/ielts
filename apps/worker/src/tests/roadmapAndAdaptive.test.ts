import { describe, expect, it } from 'vitest';
import {
  buildRoadmapItemsPlan,
  computeSkillWeights,
  determineTotalWeeks,
  identifyTopWeakPoints,
  nextAdaptiveBand,
  pickNextAdaptiveQuestion,
  scoreAdaptiveGrammarVocab,
} from '@ielts/shared';

describe('Adaptive Grammar & Vocabulary Algorithm', () => {
  it('increases band on correct answer and decreases on incorrect within [4.0, 8.5]', () => {
    expect(nextAdaptiveBand(5.5, true)).toBe(6.0);
    expect(nextAdaptiveBand(5.5, false)).toBe(5.0);
    expect(nextAdaptiveBand(8.5, true)).toBe(8.5);
    expect(nextAdaptiveBand(4.0, false)).toBe(4.0);
  });

  it('picks closest unseen question for a 15-question adaptive session', () => {
    const bank = Array.from({ length: 20 }, (_, i) => ({
      id: `q-${i}`,
      band: 4.0 + (i % 10) * 0.5,
    }));

    const answered = new Set<string>();
    const history: Array<{ band: number; isCorrect: boolean }> = [];
    let currentBand = 5.5;

    for (let step = 0; step < 15; step++) {
      const q = pickNextAdaptiveQuestion(bank, currentBand, answered);
      expect(q).not.toBeNull();
      answered.add(q!.id);
      const isCorrect = step % 3 !== 2; // 10 correct, 5 incorrect
      history.push({ band: q!.band, isCorrect });
      currentBand = nextAdaptiveBand(currentBand, isCorrect);
    }

    const score = scoreAdaptiveGrammarVocab(history);
    expect(score).toBeGreaterThanOrEqual(5.5);
    expect(score).toBeLessThanOrEqual(8.5);
    expect((score * 2) % 1).toBe(0);
  });
});

describe('Roadmap Builder & Skill Weights', () => {
  it('assigns 40% to weakest skill and 25/20/15 to remaining skills', () => {
    const weights = computeSkillWeights({
      LISTENING: 6.5,
      READING: 7.0,
      WRITING: 5.0,
      SPEAKING: 6.0,
    });

    expect(weights.WRITING).toBe(0.4);
    expect(weights.SPEAKING).toBe(0.25);
    expect(weights.LISTENING).toBe(0.2);
    expect(weights.READING).toBe(0.15);
  });

  it('builds 4-phase roadmap with 3-5 daily lessons, 1 vocab review/day, and biweekly mini-tests', () => {
    const weights = computeSkillWeights({
      LISTENING: 5.0,
      READING: 6.5,
      WRITING: 5.5,
      SPEAKING: 6.0,
    });

    const items = buildRoadmapItemsPlan({
      totalWeeks: 4,
      dailyMinutes: 30,
      skillWeights: weights,
    });

    // 4 weeks * 7 days = 28 days; 30 min -> 4 lessons/day + 1 vocab/day = 5 * 28 = 140 + 2 mini-tests (weeks 2 & 4)
    expect(items).toHaveLength(142);
    expect(items[0]!.status).toBe('CURRENT');
    expect(items.slice(1).every((i) => i.status === 'LOCKED')).toBe(true);

    const phases = new Set(items.map((i) => i.phase));
    expect(phases).toEqual(
      new Set(['FOUNDATION', 'SKILL_BUILDING', 'EXAM_STRATEGIES', 'FULL_PRACTICE'])
    );

    const miniTests = items.filter((i) => i.isMiniTest);
    expect(miniTests).toHaveLength(2);
    expect(miniTests.map((m) => m.weekNumber)).toEqual([2, 4]);

    const vocabReviews = items.filter((i) => i.isVocabReview);
    expect(vocabReviews).toHaveLength(28);

    // Weakest skill (LISTENING = 40%) has highest count among regular lessons
    const regularLessons = items.filter((i) => !i.isMiniTest && !i.isVocabReview);
    const listeningCount = regularLessons.filter((i) => i.skill === 'LISTENING').length;
    const readingCount = regularLessons.filter((i) => i.skill === 'READING').length;
    expect(listeningCount).toBeGreaterThan(readingCount);
  });

  it('determines total weeks cleanly and identifies exactly 3 weak points', () => {
    expect(determineTotalWeeks(null, 7.5, 5.5)).toBe(12);
    expect(determineTotalWeeks(null, 6.5, 6.0)).toBe(4);

    const weakPoints = identifyTopWeakPoints({
      LISTENING: 6.5,
      READING: 7.0,
      WRITING: 5.0,
      SPEAKING: 5.5,
    });
    expect(weakPoints).toHaveLength(3);
    expect(weakPoints[0]).toContain('Writing');
    expect(weakPoints[1]).toContain('Speaking');
  });
});
