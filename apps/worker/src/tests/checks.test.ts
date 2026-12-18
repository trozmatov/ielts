import { describe, expect, it } from 'vitest';
import {
  listeningContentSchema,
  readingContentSchema,
  type ListeningContentPayload,
  type ReadingContentPayload,
} from '@ielts/shared';
import {
  checkGapFillIntegrity,
  checkSafetyAndOriginality,
  computeReadabilityGrade,
  runAutomatedChecks,
} from '../engine/checks.js';
import { assignSpeakerVoices } from '../engine/tts.js';
import { answersMatch, evaluateBlindValidation } from '../engine/validator.js';
import { buildBootstrapPlan } from '../scripts/bootstrapPool.js';

function makeValidReadingPassage(): ReadingContentPayload {
  return {
    type: 'sentence_completion',
    title: 'Geothermal District Heating in Nordic Municipalities',
    topic: 'Environment',
    band: 6.5,
    cefr: 'B2+',
    estimatedMinutes: 5,
    paragraphs: [
      {
        label: 'A',
        text: 'Municipal energy planners across northern Europe increasingly rely on deep geothermal reservoirs to supply winter heating. Unlike fossil-fuel boilers that depend on volatile fuel shipments, closed geothermal loops circulate water through fractured bedrock and deliver predictable thermal output throughout the coldest months of the year. Towns with older heating grids can connect easily.',
      },
      {
        label: 'B',
        text: 'Initial drilling expenses remain substantial because exploratory boreholes often exceed two kilometres in depth. However, regional authorities have lowered upfront risk by establishing municipal guarantee funds that reimburse developers if subsurface permeability falls below projected commercial thresholds. Local councils also share geological survey maps.',
      },
      {
        label: 'C',
        text: 'Long-term operational monitoring shows that reinjecting cooled brine back into the reservoir preserves underground pressure. As a result, several district networks have operated continuously for more than three decades with minimal thermal decline and substantially lower urban air pollution. Quiet underground heat exchangers also avoid rooftop combustion noise, making residential neighbourhoods cleaner and far more peaceful for families.',
      },
    ],
    questions: [
      {
        id: 'q1',
        order: 1,
        prompt: 'Closed geothermal systems pump water through _____ to generate steady heat.',
        wordLimit: 2,
        correctAnswer: 'fractured bedrock',
        evidenceQuote: 'closed geothermal loops circulate water through fractured bedrock',
        explanationUz:
          "Matnning A paragrafida yopiq geotermal tizimlar suvni 'fractured bedrock' orqali aylantirishi aniq ko'rsatilgan.",
      },
      {
        id: 'q2',
        order: 2,
        prompt: 'Early drilling projects are costly because test wells frequently go deeper than _____.',
        wordLimit: 2,
        correctAnswer: 'two kilometres',
        evidenceQuote: 'exploratory boreholes often exceed two kilometres in depth',
        explanationUz:
          "B paragrafda dastlabki quduqlar chuqurligi ko'pincha 'two kilometres' dan oshishi yozilgan.",
      },
      {
        id: 'q3',
        order: 3,
        prompt: 'Pumping _____ back underground helps maintain stable reservoir pressure.',
        wordLimit: 2,
        correctAnswer: 'cooled brine',
        evidenceQuote: 'reinjecting cooled brine back into the reservoir preserves underground pressure',
        explanationUz:
          "C paragrafga ko'ra 'cooled brine' ni qayta haydash yerosti bosimini saqlab turadi.",
      },
    ],
    extractedVocab: [
      {
        word: 'volatile',
        ipa: '/ˈvɒl.ə.taɪl/',
        partOfSpeech: 'adjective',
        cefr: 'C1',
        definitionEn: 'Likely to change rapidly and unpredictably.',
        translationUz: "o'zgaruvchan, beqaror",
        exampleEn: 'Fuel prices remained volatile throughout the winter.',
        collocations: ['volatile markets', 'volatile prices'],
      },
      {
        word: 'substantial',
        ipa: '/səbˈstæn.ʃəl/',
        partOfSpeech: 'adjective',
        cefr: 'B2',
        definitionEn: 'Large in amount, value, or importance.',
        translationUz: 'salmoqli, katta',
        exampleEn: 'The project required substantial initial investment.',
        collocations: ['substantial cost', 'substantial progress'],
      },
      {
        word: 'permeability',
        partOfSpeech: 'noun',
        cefr: 'C1',
        definitionEn: 'The state of allowing liquids or gases to pass through.',
        translationUz: "o'tkazuvchanlik",
        exampleEn: 'Engineers measured rock permeability before drilling.',
        collocations: ['rock permeability'],
      },
    ],
  };
}

function makeValidListeningItem(): ListeningContentPayload {
  return {
    type: 'form_completion',
    title: 'University Makerspace Workshop Registration',
    topic: 'Education',
    band: 6.0,
    cefr: 'B2',
    estimatedMinutes: 4,
    accent: 'british',
    formTitle: 'Makerspace Induction Form',
    speakers: [
      { name: 'Hannah', gender: 'female', accent: 'british', role: 'Coordinator' },
      { name: 'Liam', gender: 'male', accent: 'australian', role: 'Student' },
    ],
    script: [
      {
        speaker: 'Hannah',
        text: 'Good morning! Welcome to the Engineering Makerspace. Would you like to book an induction session for Tuesday or Thursday?',
        style: 'friendly and clear',
      },
      {
        speaker: 'Liam',
        text: 'I originally wanted Thursday, but I have a lab seminar then, so let us book Tuesday afternoon instead.',
        style: 'natural conversational',
      },
      {
        speaker: 'Hannah',
        text: 'Great, Tuesday is fine. Please note that you must bring closed shoes to the workshop, and the safety badge fee is twelve pounds, though it used to be fifteen last term.',
        style: 'helpful and informative',
      },
      {
        speaker: 'Liam',
        text: 'Twelve pounds, got it. Where do we meet? Is it in the North Annex?',
        style: 'curious',
      },
      {
        speaker: 'Hannah',
        text: 'No, that room is being repainted. Please report to the Glass Atrium five minutes early.',
        style: 'clear',
      },
    ],
    questions: [
      {
        id: 'q1',
        order: 1,
        prompt: 'Selected induction day: _____',
        wordLimit: 2,
        correctAnswer: 'Tuesday',
        evidenceQuote: 'so let us book Tuesday afternoon instead',
        explanationUz:
          "Liam dastlab payshanbani xohlagan, lekin seminari sabab 'Tuesday' (seshanba) kunini tanlaydi.",
      },
      {
        id: 'q2',
        order: 2,
        prompt: 'Mandatory footwear: _____',
        wordLimit: 2,
        correctAnswer: 'closed shoes',
        evidenceQuote: 'you must bring closed shoes to the workshop',
        explanationUz: "Hannah ustaxonaga 'closed shoes' kiyib kelish shartligini aytadi.",
      },
      {
        id: 'q3',
        order: 3,
        prompt: 'Meeting location: _____',
        wordLimit: 2,
        correctAnswer: 'Glass Atrium',
        evidenceQuote: 'Please report to the Glass Atrium five minutes early.',
        explanationUz: "North Annex ta'mirda bo'lgani uchun uchrashuv joyi 'Glass Atrium'.",
      },
    ],
    extractedVocab: [
      {
        word: 'induction session',
        partOfSpeech: 'noun phrase',
        cefr: 'B2',
        definitionEn: 'An introductory training meeting for new members.',
        translationUz: "kirish mashg'uloti",
        exampleEn: 'All new lab users must attend an induction session.',
        collocations: ['attend an induction session'],
      },
      {
        word: 'mandatory',
        partOfSpeech: 'adjective',
        cefr: 'B2',
        definitionEn: 'Required by rules or law; compulsory.',
        translationUz: 'majburiy',
        exampleEn: 'Safety glasses are mandatory in the workshop.',
        collocations: ['mandatory requirement'],
      },
    ],
  };
}

describe('Content Engine Checks & Pipeline Logic', () => {
  it('validates Reading and Listening payloads with Zod schemas', () => {
    const r = makeValidReadingPassage();
    const l = makeValidListeningItem();
    expect(() => readingContentSchema.parse(r)).not.toThrow();
    expect(() => listeningContentSchema.parse(l)).not.toThrow();
  });

  it('passes automated checks for valid Reading & Listening items', () => {
    const readingRes = runAutomatedChecks('READING', makeValidReadingPassage());
    expect(readingRes.errors).toEqual([]);
    expect(readingRes.passed).toBe(true);
    expect(readingRes.metrics.wordCount).toBeGreaterThan(150);

    const listeningRes = runAutomatedChecks('LISTENING', makeValidListeningItem());
    expect(listeningRes.errors).toEqual([]);
    expect(listeningRes.passed).toBe(true);
  });

  it('rejects gap-fill answers missing verbatim or exceeding wordLimit', () => {
    const bad = makeValidReadingPassage();
    bad.questions[0]!.correctAnswer = 'underground magma chambers';
    const errors = checkGapFillIntegrity(
      bad.paragraphs.map((p) => p.text).join(' '),
      bad
    );
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects Cambridge copyright markers and unsafe content', () => {
    const errors = checkSafetyAndOriginality(
      'This passage is adapted from Cambridge IELTS 18 Test 2.'
    );
    expect(errors.length).toBe(1);
  });

  it('computes Flesch-Kincaid grade reliably', () => {
    const simpleGrade = computeReadabilityGrade('The cat sat on the mat. It was a sunny day.');
    const academicGrade = computeReadabilityGrade(
      'Thermodynamic optimization of decentralized microgrids necessitates predictive load-balancing algorithms.'
    );
    expect(academicGrade).toBeGreaterThan(simpleGrade);
  });

  it('enforces 100% answer match in blind validator evaluation', () => {
    const payload = makeValidReadingPassage();
    const passing = evaluateBlindValidation(payload, {
      solvedAnswers: [
        { questionId: 'q1', answer: 'fractured bedrock', confidence: 0.99, reasoning: 'A' },
        { questionId: 'q2', answer: 'two kilometres', confidence: 0.99, reasoning: 'B' },
        { questionId: 'q3', answer: 'cooled brine', confidence: 0.99, reasoning: 'C' },
      ],
      hasMultipleValidAnswers: false,
      distractorsLogical: true,
      explanationsAccurate: true,
      languageNatural: true,
      issues: [],
      approved: true,
    });
    expect(passing.passed).toBe(true);

    const failing = evaluateBlindValidation(payload, {
      solvedAnswers: [
        { questionId: 'q1', answer: 'fossil boilers', confidence: 0.9, reasoning: 'wrong' },
        { questionId: 'q2', answer: 'two kilometres', confidence: 0.99, reasoning: 'ok' },
        { questionId: 'q3', answer: 'cooled brine', confidence: 0.99, reasoning: 'ok' },
      ],
      hasMultipleValidAnswers: false,
      distractorsLogical: true,
      explanationsAccurate: true,
      languageNatural: true,
      issues: [],
      approved: true,
    });
    expect(failing.passed).toBe(false);
    expect(failing.mismatches[0]).toContain('q1');
  });

  it('matches minor leading article differences cleanly', () => {
    expect(answersMatch('Glass Atrium', 'the Glass Atrium')).toBe(true);
    expect(answersMatch('TRUE', 'FALSE')).toBe(false);
  });

  it('assigns distinct male/female voices and accent styles for Listening TTS', () => {
    const voices = assignSpeakerVoices(makeValidListeningItem());
    expect(voices).toHaveLength(2);
    expect(voices[0]!.voice).not.toBe(voices[1]!.voice);
    expect(voices[1]!.accentStyle).toContain('Australian');
  });

  it('builds a balanced 50 Reading + 50 Listening bootstrap plan', () => {
    const plan = buildBootstrapPlan();
    const reading = plan.filter((p) => p.skill === 'READING');
    const listening = plan.filter((p) => p.skill === 'LISTENING');
    expect(reading).toHaveLength(50);
    expect(listening).toHaveLength(50);
    expect(plan).toHaveLength(100);
  });
});
