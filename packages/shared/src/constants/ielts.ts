export const SKILLS = [
  'LISTENING',
  'READING',
  'WRITING',
  'SPEAKING',
  'GRAMMAR_VOCAB',
] as const;

export type Skill = (typeof SKILLS)[number];

export const CORE_SKILLS = ['LISTENING', 'READING', 'WRITING', 'SPEAKING'] as const;
export type CoreSkill = (typeof CORE_SKILLS)[number];

export const SKILL_LABELS_UZ: Record<Skill, string> = {
  LISTENING: 'Tinglab tushunish (Listening)',
  READING: "O'qib tushunish (Reading)",
  WRITING: 'Yozish (Writing)',
  SPEAKING: 'Gapirish (Speaking)',
  GRAMMAR_VOCAB: "Grammatika va lug'at",
};

export const SKILL_SHORT_UZ: Record<Skill, string> = {
  LISTENING: 'Listening',
  READING: 'Reading',
  WRITING: 'Writing',
  SPEAKING: 'Speaking',
  GRAMMAR_VOCAB: 'Grammar & Vocab',
};

export const EXERCISE_TYPES = {
  LISTENING: ['form_completion', 'mcq', 'map_labelling', 'dictation'] as const,
  READING: [
    'tfng',
    'ynng',
    'matching_headings',
    'sentence_completion',
    'skimming',
    'context_vocab',
  ] as const,
  WRITING: [
    'paraphrase',
    'linking_words',
    'intro_thesis',
    'error_correction',
    'task1_summary',
    'task1_full',
    'task2_full',
  ] as const,
  SPEAKING: ['part1', 'part2_cue_card', 'part3', 'shadowing', 'pronunciation'] as const,
  GRAMMAR_VOCAB: ['adaptive_mcq', 'collocations'] as const,
} as const;

export const ALL_EXERCISE_TYPES = [
  ...EXERCISE_TYPES.LISTENING,
  ...EXERCISE_TYPES.READING,
  ...EXERCISE_TYPES.WRITING,
  ...EXERCISE_TYPES.SPEAKING,
  ...EXERCISE_TYPES.GRAMMAR_VOCAB,
] as const;

export type ExerciseType = (typeof ALL_EXERCISE_TYPES)[number];

export const INTEREST_TOPICS = [
  { id: 'environment', labelEn: 'Environment', labelUz: 'Ekologiya va tabiat' },
  { id: 'education', labelEn: 'Education', labelUz: "Ta'lim va ilm-fan" },
  { id: 'technology', labelEn: 'Technology', labelUz: 'Texnologiya va AI' },
  { id: 'health', labelEn: 'Health', labelUz: "Sog'liqni saqlash" },
  { id: 'business', labelEn: 'Business', labelUz: 'Biznes va iqtisod' },
  { id: 'science', labelEn: 'Science', labelUz: 'Fan va kashfiyotlar' },
  { id: 'society', labelEn: 'Society', labelUz: 'Jamiyat va madaniyat' },
  { id: 'travel', labelEn: 'Travel & Cities', labelUz: 'Sayohat va shaharlar' },
] as const;

export const TARGET_BANDS = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0] as const;
export type TargetBand = (typeof TARGET_BANDS)[number];

export const DAILY_MINUTES_OPTIONS = [10, 20, 30, 45] as const;
export type DailyMinutesOption = (typeof DAILY_MINUTES_OPTIONS)[number];

export const CEFR_BY_BAND: Record<number, string> = {
  4.0: 'B1',
  4.5: 'B1',
  5.0: 'B1+',
  5.5: 'B2',
  6.0: 'B2',
  6.5: 'B2+',
  7.0: 'C1',
  7.5: 'C1',
  8.0: 'C1+',
  8.5: 'C2',
};

export const ROADMAP_PHASES = [
  'FOUNDATION',
  'SKILL_BUILDING',
  'EXAM_STRATEGIES',
  'FULL_PRACTICE',
] as const;
export type RoadmapPhase = (typeof ROADMAP_PHASES)[number];
