import { defineStore } from 'pinia';
import { ref } from 'vue';
import { calculateSm2Next, type VocabCardPublic } from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from './auth';
import { VOCAB_DEMO_DECK } from '@/data/vocabDemoDeck';

const DEMO_VOCAB_PROGRESS_KEY = 'ielts_demo_vocab_progress';

export const useVocabStore = defineStore('vocab', () => {
  const cards = ref<VocabCardPublic[]>([]);
  const selectedTopic = ref<string>('ALL');
  const learnedCount = ref(0);
  const loading = ref(false);

  function loadDemoProgress(): Record<
    string,
    { easeFactor: number; intervalDays: number; repetitions: number; nextReviewAt: string }
  > {
    try {
      const raw = localStorage.getItem(DEMO_VOCAB_PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  async function fetchDue(topic = selectedTopic.value): Promise<void> {
    const auth = useAuthStore();
    selectedTopic.value = topic;
    loading.value = true;
    try {
      if (auth.isDemoMode) {
        const progressMap = loadDemoProgress();
        const now = Date.now();
        learnedCount.value = Object.values(progressMap).filter((p) => p.repetitions >= 1).length;
        cards.value = VOCAB_DEMO_DECK.filter((c) => {
          if (topic !== 'ALL' && c.topic !== topic) return false;
          const p = progressMap[c.id];
          if (!p) return true;
          return new Date(p.nextReviewAt).getTime() <= now;
        }).map((c) => ({
          ...c,
          progress: progressMap[c.id] ?? null,
        }));
        return;
      }

      const params = new URLSearchParams();
      if (topic !== 'ALL') params.set('topic', topic);
      const data = await apiFetch<{ cards: VocabCardPublic[] }>(
        `/api/vocab/due?${params.toString()}`
      );
      cards.value = data.cards;

      const topicInfo = await apiFetch<{ learnedCount: number }>('/api/vocab/topics').catch(
        () => ({ learnedCount: 0 })
      );
      learnedCount.value = topicInfo.learnedCount;
    } finally {
      loading.value = false;
    }
  }

  async function reviewCard(cardId: string, quality: number): Promise<number> {
    const auth = useAuthStore();
    if (auth.isDemoMode) {
      const progressMap = loadDemoProgress();
      const prev = progressMap[cardId] ?? {
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
      };
      const next = calculateSm2Next(prev, quality);
      progressMap[cardId] = {
        easeFactor: next.easeFactor,
        intervalDays: next.intervalDays,
        repetitions: next.repetitions,
        nextReviewAt: next.nextReviewAt.toISOString(),
      };
      localStorage.setItem(DEMO_VOCAB_PROGRESS_KEY, JSON.stringify(progressMap));
      learnedCount.value = Object.values(progressMap).filter((p) => p.repetitions >= 1).length;
      cards.value = cards.value.filter((c) => c.id !== cardId);
      if (auth.user) {
        auth.user = { ...auth.user, xp: (auth.user.xp ?? 0) + 5 };
        localStorage.setItem('ielts_dev_demo_user', JSON.stringify(auth.user));
      }
      return next.intervalDays;
    }

    const res = await apiFetch<{
      progress: { intervalDays: number };
      xpEarned: number;
    }>(`/api/vocab/${cardId}/review`, {
      method: 'POST',
      body: JSON.stringify({ quality }),
    });
    cards.value = cards.value.filter((c) => c.id !== cardId);
    learnedCount.value += 1;
    await auth.fetchMe();
    return res.progress.intervalDays;
  }

  return {
    cards,
    selectedTopic,
    learnedCount,
    loading,
    fetchDue,
    reviewCard,
  };
});
