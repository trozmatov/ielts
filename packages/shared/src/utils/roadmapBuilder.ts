import {
  CORE_SKILLS,
  EXERCISE_TYPES,
  type CoreSkill,
  type RoadmapPhase,
} from '../constants/ielts.js';

export interface RoadmapPlanItem {
  weekNumber: number;
  dayNumber: number;
  orderIndex: number;
  phase: RoadmapPhase;
  skill: CoreSkill;
  exerciseType: string;
  isMiniTest: boolean;
  isVocabReview: boolean;
  status: 'LOCKED' | 'CURRENT' | 'COMPLETED';
}

const WEIGHT_TIERS = [0.4, 0.25, 0.2, 0.15] as const;

/**
 * Eng zaif ko'nikmaga 40%, keyingilariga 25% / 20% / 15% ulush ajratadi.
 */
export function computeSkillWeights(
  bands: Record<CoreSkill, number>
): Record<CoreSkill, number> {
  const sorted = [...CORE_SKILLS].sort((a, b) => bands[a] - bands[b]);
  const weights: Record<CoreSkill, number> = {
    LISTENING: 0.25,
    READING: 0.25,
    WRITING: 0.25,
    SPEAKING: 0.25,
  };

  sorted.forEach((skill, idx) => {
    weights[skill] = WEIGHT_TIERS[idx] ?? 0.15;
  });

  return weights;
}

export function determineTotalWeeks(
  examDate: Date | string | null | undefined,
  targetBand: number,
  overallBand: number
): number {
  if (examDate) {
    const dt = typeof examDate === 'string' ? new Date(examDate) : examDate;
    const diffWeeks = Math.ceil((dt.getTime() - Date.now()) / (7 * 86_400_000));
    if (Number.isFinite(diffWeeks) && diffWeeks >= 2) {
      return Math.max(4, Math.min(16, diffWeeks));
    }
  }

  const gap = Math.max(0.5, targetBand - overallBand);
  if (gap <= 0.5) return 4;
  if (gap <= 1.0) return 6;
  if (gap <= 1.5) return 8;
  return 12;
}

function getPhaseForWeek(week: number, totalWeeks: number): RoadmapPhase {
  const ratio = week / Math.max(1, totalWeeks);
  if (ratio <= 0.25) return 'FOUNDATION';
  if (ratio <= 0.6) return 'SKILL_BUILDING';
  if (ratio <= 0.85) return 'EXAM_STRATEGIES';
  return 'FULL_PRACTICE';
}

function buildWeightedSkillSequence(
  weights: Record<CoreSkill, number>
): CoreSkill[] {
  // 20 ta slotda 40/25/20/15 aniq saqlanadi (8, 5, 4, 3)
  const slots: CoreSkill[] = [];
  const entries = [...CORE_SKILLS].map((skill) => ({
    skill,
    count: Math.max(1, Math.round((weights[skill] ?? 0.25) * 20)),
  }));

  const maxCount = Math.max(...entries.map((e) => e.count));
  for (let round = 0; round < maxCount; round++) {
    for (const entry of entries) {
      if (round < entry.count) {
        slots.push(entry.skill);
      }
    }
  }
  return slots;
}

function pickExerciseTypeForPhase(
  skill: CoreSkill,
  phase: RoadmapPhase,
  cursor: number
): string {
  if (skill === 'WRITING') {
    if (phase === 'FOUNDATION') {
      const list = ['paraphrase', 'linking_words', 'error_correction'] as const;
      return list[cursor % list.length]!;
    }
    if (phase === 'SKILL_BUILDING') {
      const list = ['intro_thesis', 'task1_summary', 'paraphrase'] as const;
      return list[cursor % list.length]!;
    }
    const list = ['task1_full', 'task2_full'] as const;
    return list[cursor % list.length]!;
  }

  if (skill === 'SPEAKING') {
    if (phase === 'FOUNDATION') {
      const list = ['part1', 'shadowing', 'pronunciation'] as const;
      return list[cursor % list.length]!;
    }
    if (phase === 'SKILL_BUILDING') {
      const list = ['part1', 'part2_cue_card'] as const;
      return list[cursor % list.length]!;
    }
    const list = ['part2_cue_card', 'part3'] as const;
    return list[cursor % list.length]!;
  }

  const all = EXERCISE_TYPES[skill];
  return all[cursor % all.length]!;
}

export function buildRoadmapItemsPlan(params: {
  totalWeeks: number;
  dailyMinutes: number;
  skillWeights: Record<CoreSkill, number>;
  startingWeek?: number;
  markFirstCurrent?: boolean;
}): RoadmapPlanItem[] {
  const lessonsPerDay =
    params.dailyMinutes >= 45 ? 5 : params.dailyMinutes >= 30 ? 4 : 3;
  const startWeek = params.startingWeek ?? 1;
  const markFirst = params.markFirstCurrent ?? true;
  const skillCycle = buildWeightedSkillSequence(params.skillWeights);

  const items: RoadmapPlanItem[] = [];
  let skillCursor = 0;
  let isFirst = true;

  for (let week = startWeek; week <= params.totalWeeks; week++) {
    const phase = getPhaseForWeek(week, params.totalWeeks);

    for (let day = 1; day <= 7; day++) {
      let orderIndex = 1;

      for (let i = 0; i < lessonsPerDay; i++) {
        const skill = skillCycle[skillCursor % skillCycle.length]!;
        const exerciseType = pickExerciseTypeForPhase(skill, phase, skillCursor);
        skillCursor += 1;

        items.push({
          weekNumber: week,
          dayNumber: day,
          orderIndex: orderIndex++,
          phase,
          skill,
          exerciseType,
          isMiniTest: false,
          isVocabReview: false,
          status: markFirst && isFirst ? 'CURRENT' : 'LOCKED',
        });
        isFirst = false;
      }

      // Har kuni 1 ta lug'at takrorlash tuguni
      items.push({
        weekNumber: week,
        dayNumber: day,
        orderIndex: orderIndex++,
        phase,
        skill: 'READING',
        exerciseType: 'vocab_review',
        isMiniTest: false,
        isVocabReview: true,
        status: 'LOCKED',
      });

      // Har 2 haftada 10 daqiqalik mini-test (juft hafta 7-kuni)
      if (week % 2 === 0 && day === 7) {
        items.push({
          weekNumber: week,
          dayNumber: day,
          orderIndex: orderIndex++,
          phase,
          skill: 'READING',
          exerciseType: 'mini_test',
          isMiniTest: true,
          isVocabReview: false,
          status: 'LOCKED',
        });
      }
    }
  }

  return items;
}

const WEAK_POINT_SUGGESTIONS: Record<CoreSkill, string> = {
  LISTENING:
    'Listening: Raqam, sana va distraktor (fikr o‘zgarishi) qismlarini ilg‘ash',
  READING:
    "Reading: True/False/Not Given farqini ajratish va tez skimming texnikasi",
  WRITING:
    'Writing: Tezis tuzish, bog‘lovchi so‘zlar (cohesion) va akademik parafraz',
  SPEAKING:
    "Speaking: Part 2 da 1 daqiqa to'xtamasdan gapirish va talaffuz ravonligi",
};

export function identifyTopWeakPoints(
  bands: Record<CoreSkill, number>
): string[] {
  const sorted = [...CORE_SKILLS].sort((a, b) => bands[a] - bands[b]);
  return sorted.slice(0, 3).map((s) => WEAK_POINT_SUGGESTIONS[s]);
}
