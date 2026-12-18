import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  calculateOverallBand,
  identifyTopWeakPoints,
  rawScoreToBand,
  roundToIeltsBand,
  scoreAdaptiveGrammarVocab,
  type PlacementAnswersState,
  type PlacementCompleteResponse,
  type PlacementSection,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from './auth';
import { PLACEMENT_DEMO_BANK, type PlacementBankData } from '@/data/placementDemoBank';

const DEMO_PLACEMENT_KEY = 'ielts_demo_placement_state';
const DEMO_RESULT_KEY = 'ielts_demo_placement_result';

export interface PlacementSession {
  id: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  currentSection: PlacementSection;
  answers: PlacementAnswersState;
}

function emptyAnswers(): PlacementAnswersState {
  return {
    grammarVocab: [],
    listening: {},
    reading: {},
    writingText: '',
    speaking: { part1Answers: [] },
  };
}

export const usePlacementStore = defineStore('placement', () => {
  const session = ref<PlacementSession | null>(null);
  const bank = ref<PlacementBankData>(PLACEMENT_DEMO_BANK);
  const completedResult = ref<PlacementCompleteResponse | null>(null);
  const loading = ref(false);

  function loadDemoState() {
    try {
      const rawSession = localStorage.getItem(DEMO_PLACEMENT_KEY);
      if (rawSession) {
        session.value = JSON.parse(rawSession) as PlacementSession;
      }
      const rawResult = localStorage.getItem(DEMO_RESULT_KEY);
      if (rawResult) {
        completedResult.value = JSON.parse(rawResult) as PlacementCompleteResponse;
      }
    } catch {
      // ignore
    }
  }

  function saveDemoState() {
    try {
      if (session.value) {
        localStorage.setItem(DEMO_PLACEMENT_KEY, JSON.stringify(session.value));
      }
      if (completedResult.value) {
        localStorage.setItem(DEMO_RESULT_KEY, JSON.stringify(completedResult.value));
      }
    } catch {
      // ignore
    }
  }

  async function fetchCurrent(): Promise<void> {
    const auth = useAuthStore();
    loading.value = true;
    try {
      if (auth.isDemoMode) {
        loadDemoState();
        bank.value = PLACEMENT_DEMO_BANK;
        return;
      }

      const data = await apiFetch<{
        placement: PlacementSession | null;
        bank: PlacementBankData;
      }>('/api/placement/current');
      bank.value = data.bank;
      if (data.placement) {
        session.value = {
          ...data.placement,
          answers: { ...emptyAnswers(), ...(data.placement.answers ?? {}) },
        };
      }
    } finally {
      loading.value = false;
    }
  }

  async function startOrResume(): Promise<PlacementSession> {
    const auth = useAuthStore();
    if (auth.isDemoMode) {
      loadDemoState();
      if (session.value && session.value.status === 'IN_PROGRESS') {
        return session.value;
      }
      session.value = {
        id: 'demo-placement-1',
        status: 'IN_PROGRESS',
        currentSection: 'GRAMMAR_VOCAB',
        answers: emptyAnswers(),
      };
      completedResult.value = null;
      saveDemoState();
      return session.value;
    }

    const res = await apiFetch<{ placement: PlacementSession }>('/api/placement/start', {
      method: 'POST',
    });
    session.value = {
      ...res.placement,
      answers: { ...emptyAnswers(), ...(res.placement.answers ?? {}) },
    };
    return session.value;
  }

  async function saveProgress(
    currentSection: PlacementSection,
    answers: PlacementAnswersState
  ): Promise<void> {
    const auth = useAuthStore();
    if (!session.value) return;
    session.value = { ...session.value, currentSection, answers };

    if (auth.isDemoMode) {
      saveDemoState();
      return;
    }

    await apiFetch(`/api/placement/${session.value.id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ currentSection, answers }),
    }).catch(() => undefined);
  }

  async function completePlacement(
    answers: PlacementAnswersState
  ): Promise<PlacementCompleteResponse> {
    const auth = useAuthStore();
    loading.value = true;
    try {
      if (auth.isDemoMode) {
        const gvBand = scoreAdaptiveGrammarVocab(answers.grammarVocab);

        const listeningQs = bank.value.listening.flatMap((s) => s.questions);
        let lCorrect = 0;
        for (const q of listeningQs) {
          if (
            (answers.listening[q.id] ?? '').trim().toLowerCase() ===
            q.correctAnswer.trim().toLowerCase()
          ) {
            lCorrect += 1;
          }
        }
        const listeningBand = rawScoreToBand(lCorrect, listeningQs.length);

        const readingQs = bank.value.reading.flatMap((p) => p.questions);
        let rCorrect = 0;
        for (const q of readingQs) {
          if (
            (answers.reading[q.id] ?? '').trim().toLowerCase() ===
            q.correctAnswer.trim().toLowerCase()
          ) {
            rCorrect += 1;
          }
        }
        const readingBand = rawScoreToBand(rCorrect, readingQs.length);

        const words = answers.writingText.trim().split(/\s+/).filter(Boolean).length;
        const writingBand = roundToIeltsBand(words >= 110 ? 6.0 : words >= 50 ? 5.5 : 4.5);

        const speakSec =
          answers.speaking.part1Answers.reduce((s, a) => s + a.durationSec, 0) +
          (answers.speaking.part2CueCard?.durationSec ?? 0);
        const speakingBand = roundToIeltsBand(speakSec >= 40 ? 6.0 : speakSec >= 10 ? 5.5 : 5.0);

        const overall = calculateOverallBand({
          listening: listeningBand,
          reading: readingBand,
          writing: writingBand,
          speaking: speakingBand,
        });

        const weakPoints = identifyTopWeakPoints({
          LISTENING: listeningBand,
          READING: readingBand,
          WRITING: writingBand,
          SPEAKING: speakingBand,
        });

        const result: PlacementCompleteResponse = {
          id: session.value?.id ?? 'demo-placement-1',
          bands: {
            grammarVocab: gvBand,
            listening: listeningBand,
            reading: readingBand,
            writing: writingBand,
            speaking: speakingBand,
            overall,
          },
          weakPoints,
          targetGap: Number(
            Math.max(0, (auth.user?.targetBand ?? 7.0) - overall).toFixed(1)
          ),
          isEstimated: true,
          roadmapId: 'demo-roadmap-1',
        };

        if (session.value) {
          session.value.status = 'COMPLETED';
          session.value.answers = answers;
        }
        completedResult.value = result;
        saveDemoState();

        if (auth.user) {
          auth.user = {
            ...auth.user,
            estimatedBands: {
              listening: listeningBand,
              reading: readingBand,
              writing: writingBand,
              speaking: speakingBand,
              overall,
            },
          };
          localStorage.setItem('ielts_dev_demo_user', JSON.stringify(auth.user));
        }

        return result;
      }

      const result = await apiFetch<PlacementCompleteResponse>(
        `/api/placement/${session.value!.id}/complete`,
        {
          method: 'POST',
          body: JSON.stringify({ answers }),
        }
      );
      completedResult.value = result;
      if (session.value) {
        session.value.status = 'COMPLETED';
      }
      await auth.fetchMe();
      return result;
    } finally {
      loading.value = false;
    }
  }

  return {
    session,
    bank,
    completedResult,
    loading,
    fetchCurrent,
    startOrResume,
    saveProgress,
    completePlacement,
  };
});
