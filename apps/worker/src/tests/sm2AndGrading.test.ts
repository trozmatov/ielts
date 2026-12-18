import { describe, expect, it } from 'vitest';
import {
  aiWritingSpeakingFeedbackSchema,
  calculateSm2Next,
  speakingContentSchema,
  writingContentSchema,
} from '@ielts/shared';

describe('SM-2 Spaced Repetition Algorithm', () => {
  it('progresses intervals 1 -> 6 -> round(interval * EF) on good recall', () => {
    const now = new Date('2026-12-15T12:00:00Z');
    const step1 = calculateSm2Next(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0 },
      4,
      now
    );
    expect(step1.repetitions).toBe(1);
    expect(step1.intervalDays).toBe(1);

    const step2 = calculateSm2Next(step1, 4, now);
    expect(step2.repetitions).toBe(2);
    expect(step2.intervalDays).toBe(6);

    const step3 = calculateSm2Next(step2, 5, now);
    expect(step3.repetitions).toBe(3);
    expect(step3.intervalDays).toBeGreaterThanOrEqual(14);
    expect(step3.nextReviewAt.getTime()).toBeGreaterThan(now.getTime());
  });

  it('resets repetitions to 0 and interval to 1 day when quality < 3 while clamping EF >= 1.3', () => {
    const res = calculateSm2Next(
      { easeFactor: 1.4, intervalDays: 15, repetitions: 4 },
      0
    );
    expect(res.repetitions).toBe(0);
    expect(res.intervalDays).toBe(1);
    expect(res.easeFactor).toBe(1.3);
  });
});

describe('Writing, Speaking & AI Grading Schemas', () => {
  it('validates Writing Task 1 Chart JSON + Band 6/7/8 model answers', () => {
    const sample = {
      type: 'task1_full',
      title: 'Urban Commuting Modes (2015–2025)',
      topic: 'Environment',
      band: 7.0,
      cefr: 'C1',
      prompt: 'Summarise the information by selecting and reporting the main features.',
      chartData: {
        chartType: 'bar',
        title: 'Share of Daily Commuters (%)',
        unit: '%',
        labels: ['2015', '2020', '2025'],
        datasets: [
          { label: 'Public Transit', data: [32, 41, 52] },
          { label: 'Private Cars', data: [58, 46, 33] },
        ],
      },
      minWords: 150,
      maxWords: 220,
      tipsUz: ["Asosiy tendensiyani Overview da yozing."],
      modelAnswers: {
        band6: 'The bar chart shows changes in commuting modes between 2015 and 2025...',
        band7: 'Overall, public transit usage grew steadily while private car reliance fell...',
        band8: 'The chart illustrates a pronounced shift away from private vehicles toward transit...',
      },
    };

    expect(() => writingContentSchema.parse(sample)).not.toThrow();
  });

  it('validates Speaking Cue Card and AI 4-criterion grading schema', () => {
    const sp = {
      type: 'part2_cue_card',
      title: 'Describe an eco-friendly habit you adopted',
      topic: 'Environment',
      band: 6.5,
      cefr: 'B2+',
      questions: ['Describe an eco-friendly habit you adopted recently.'],
      cueCard: {
        title: 'Describe an eco-friendly habit you adopted',
        bullets: ['what the habit is', 'when you started', 'how difficult it was', 'why it matters'],
        prepSeconds: 60,
        speakSeconds: 120,
      },
      tipsUz: ["Har bir bandni misol bilan boyiting."],
      modelAnswers: {
        band6: 'I started carrying a reusable bottle to university every day...',
        band7: 'One sustainable habit I adopted last year was replacing single-use plastics...',
        band8: 'A particularly impactful environmental habit I cultivated recently involves...',
      },
    };
    expect(() => speakingContentSchema.parse(sp)).not.toThrow();

    const grading = {
      criterion_scores: { FC: 6.5, LR: 6.5, GRA: 6.0, Pronunciation: 6.5 },
      overall: 6.5,
      strengths: ["Fikrlar izchil bog'langan"],
      improvements: ["Murakkab zamon shakllarini ko'proq ishlating"],
      corrected_version: 'One sustainable habit I adopted last year was...',
      uz_explanation: "Umuman olganda ravon gapirdingiz, lug'at boyligi yaxshi.",
    };
    expect(() => aiWritingSpeakingFeedbackSchema.parse(grading)).not.toThrow();
  });
});
