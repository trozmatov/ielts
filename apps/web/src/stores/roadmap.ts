import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  buildRoadmapItemsPlan,
  calculateOverallBand,
  computeSkillWeights,
  determineTotalWeeks,
  type CoreSkill,
  type RoadmapPhase,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import {
  getPendingAttempts,
  queueOfflineAttempt,
  removePendingAttempt,
} from '@/lib/offlineDb';
import { useAuthStore } from './auth';

export interface RoadmapNode {
  id: string;
  weekNumber: number;
  dayNumber: number;
  orderIndex: number;
  phase: RoadmapPhase;
  skill: CoreSkill;
  exerciseType: string;
  isMiniTest: boolean;
  isVocabReview: boolean;
  contentItemId: string | null;
  status: 'LOCKED' | 'CURRENT' | 'COMPLETED';
}

export interface RoadmapData {
  id: string;
  targetBand: number;
  dailyMinutes: number;
  skillWeights: Record<CoreSkill, number>;
  currentPhase: RoadmapPhase;
  totalWeeks: number;
  lastAdaptedAt: string | null;
  items: RoadmapNode[];
}

export interface DashboardData {
  user: {
    name: string | null;
    targetBand: number;
    dailyMinutes: number;
    xp: number;
    level: number;
    estimatedBands: {
      listening: number | null;
      reading: number | null;
      writing: number | null;
      speaking: number | null;
      overall: number | null;
    } | null;
  };
  streak: {
    currentStreak: number;
    longestStreak: number;
    todayMinutes: number;
  };
  daysUntilExam: number | null;
  placementStatus: 'IN_PROGRESS' | 'COMPLETED' | null;
  todayPlan: RoadmapNode[];
  weeklyReport?: {
    totalAttempts: number;
    bySkill: Record<string, { attempts: number; avgPct: number }>;
  };
  continueTarget: {
    route: string;
    label: string;
  };
}

const DEMO_ROADMAP_KEY = 'ielts_demo_roadmap';
const DEMO_STREAK_KEY = 'ielts_demo_streak';

export const useRoadmapStore = defineStore('roadmap', () => {
  const roadmap = ref<RoadmapData | null>(null);
  const dashboard = ref<DashboardData | null>(null);
  const loading = ref(false);

  function ensureDemoRoadmap(): RoadmapData | null {
    const auth = useAuthStore();
    try {
      const raw = localStorage.getItem(DEMO_ROADMAP_KEY);
      if (raw) {
        return JSON.parse(raw) as RoadmapData;
      }
    } catch {
      // ignore
    }

    const bands = auth.user?.estimatedBands;
    if (!bands || bands.overall === null) return null;

    const skillBands: Record<CoreSkill, number> = {
      LISTENING: bands.listening ?? 5.5,
      READING: bands.reading ?? 5.5,
      WRITING: bands.writing ?? 5.5,
      SPEAKING: bands.speaking ?? 5.5,
    };

    const weights = computeSkillWeights(skillBands);
    const totalWeeks = determineTotalWeeks(
      auth.user?.examDate ?? null,
      auth.user?.targetBand ?? 7.0,
      bands.overall
    );
    const plan = buildRoadmapItemsPlan({
      totalWeeks,
      dailyMinutes: auth.user?.dailyMinutes ?? 20,
      skillWeights: weights,
    });

    const created: RoadmapData = {
      id: 'demo-roadmap-1',
      targetBand: auth.user?.targetBand ?? 7.0,
      dailyMinutes: auth.user?.dailyMinutes ?? 20,
      skillWeights: weights,
      currentPhase: 'FOUNDATION',
      totalWeeks,
      lastAdaptedAt: null,
      items: plan.map((it, idx) => ({
        ...it,
        id: `demo-node-${idx + 1}`,
        contentItemId: null,
      })),
    };
    localStorage.setItem(DEMO_ROADMAP_KEY, JSON.stringify(created));
    return created;
  }

  async function fetchRoadmap(): Promise<RoadmapData | null> {
    const auth = useAuthStore();
    loading.value = true;
    try {
      if (auth.isDemoMode) {
        roadmap.value = ensureDemoRoadmap();
        return roadmap.value;
      }

      const data = await apiFetch<{ roadmap: RoadmapData | null }>('/api/roadmap/current');
      roadmap.value = data.roadmap;
      return data.roadmap;
    } finally {
      loading.value = false;
    }
  }

  async function fetchDashboard(): Promise<DashboardData | null> {
    const auth = useAuthStore();
    loading.value = true;
    try {
      if (auth.isDemoMode) {
        const rm = ensureDemoRoadmap();
        roadmap.value = rm;

        let streakData = { currentStreak: 0, longestStreak: 0, todayMinutes: 0 };
        try {
          const rawS = localStorage.getItem(DEMO_STREAK_KEY);
          if (rawS) streakData = JSON.parse(rawS);
        } catch {
          // ignore
        }

        const rawPlacement = localStorage.getItem('ielts_demo_placement_state');
        const placementStatus = rawPlacement
          ? ((JSON.parse(rawPlacement) as { status: 'IN_PROGRESS' | 'COMPLETED' }).status)
          : null;

        const currentNode =
          rm?.items.find((i) => i.status === 'CURRENT') ??
          rm?.items.find((i) => i.status === 'LOCKED') ??
          null;
        const todayPlan = rm
          ? rm.items.filter(
              (i) =>
                i.weekNumber === (currentNode?.weekNumber ?? 1) &&
                i.dayNumber === (currentNode?.dayNumber ?? 1)
            )
          : [];

        const daysUntilExam = auth.user?.examDate
          ? Math.max(
              0,
              Math.ceil((new Date(auth.user.examDate).getTime() - Date.now()) / 86_400_000)
            )
          : null;

        dashboard.value = {
          user: {
            name: auth.user?.name ?? null,
            targetBand: auth.user?.targetBand ?? 6.5,
            dailyMinutes: auth.user?.dailyMinutes ?? 20,
            xp: auth.user?.xp ?? 0,
            level: auth.user?.level ?? 1,
            estimatedBands: auth.user?.estimatedBands ?? null,
          },
          streak: streakData,
          daysUntilExam,
          placementStatus,
          todayPlan,
          weeklyReport: {
            totalAttempts: rm?.items.filter((i) => i.status === 'COMPLETED').length ?? 0,
            bySkill: {
              LISTENING: { attempts: streakData.todayMinutes > 0 ? 1 : 0, avgPct: 75 },
              READING: { attempts: 1, avgPct: 80 },
              WRITING: { attempts: 0, avgPct: 0 },
              SPEAKING: { attempts: 0, avgPct: 0 },
            },
          },
          continueTarget:
            placementStatus !== 'COMPLETED'
              ? { route: '/placement', label: 'Placement testni boshlash' }
              : currentNode
                ? {
                    route: `/practice?skill=${currentNode.skill}&type=${currentNode.exerciseType}&roadmapItemId=${currentNode.id}`,
                    label: 'Bugungi mashqni davom ettirish',
                  }
                : { route: '/roadmap', label: 'Roadmapni ko‘rish' },
        };
        return dashboard.value;
      }

      const data = await apiFetch<DashboardData>('/api/dashboard');
      dashboard.value = data;
      return data;
    } finally {
      loading.value = false;
    }
  }

  async function submitAttempt(input: {
    contentItemId: string;
    roadmapItemId?: string | null;
    skill: CoreSkill;
    answers: Record<string, unknown>;
    scoreRaw: number;
    scoreMax: number;
    timeSec: number;
  }): Promise<{ xpEarned: number }> {
    const auth = useAuthStore();
    const clientAttemptId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const xpEarned = Math.max(5, input.scoreRaw * 10 + 5);

    if (auth.isDemoMode) {
      if (auth.user) {
        const nextXp = (auth.user.xp ?? 0) + xpEarned;
        auth.user = {
          ...auth.user,
          xp: nextXp,
          level: Math.floor(nextXp / 100) + 1,
        };
        localStorage.setItem('ielts_dev_demo_user', JSON.stringify(auth.user));
      }

      const prevStreak = (() => {
        try {
          const r = localStorage.getItem(DEMO_STREAK_KEY);
          return r ? JSON.parse(r) : { currentStreak: 0, longestStreak: 0, todayMinutes: 0 };
        } catch {
          return { currentStreak: 0, longestStreak: 0, todayMinutes: 0 };
        }
      })();
      const updatedStreak = {
        currentStreak: Math.max(1, prevStreak.currentStreak),
        longestStreak: Math.max(1, prevStreak.longestStreak),
        todayMinutes: prevStreak.todayMinutes + Math.max(1, Math.round(input.timeSec / 60)),
      };
      localStorage.setItem(DEMO_STREAK_KEY, JSON.stringify(updatedStreak));

      const rm = ensureDemoRoadmap();
      if (rm && input.roadmapItemId) {
        const idx = rm.items.findIndex((i) => i.id === input.roadmapItemId);
        if (idx >= 0) {
          rm.items[idx]!.status = 'COMPLETED';
          const nextIdx = rm.items.findIndex((i, k) => k > idx && i.status === 'LOCKED');
          if (nextIdx >= 0) {
            rm.items[nextIdx]!.status = 'CURRENT';
          }
          localStorage.setItem(DEMO_ROADMAP_KEY, JSON.stringify(rm));
          roadmap.value = rm;
        }
      }
      return { xpEarned };
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await queueOfflineAttempt({
        clientAttemptId,
        ...input,
        createdAt: new Date().toISOString(),
      });
      return { xpEarned };
    }

    try {
      const res = await apiFetch<{ xpEarned: number }>('/api/attempts', {
        method: 'POST',
        body: JSON.stringify({ ...input, clientAttemptId }),
      });
      await auth.fetchMe();
      return { xpEarned: res.xpEarned };
    } catch {
      await queueOfflineAttempt({
        clientAttemptId,
        ...input,
        createdAt: new Date().toISOString(),
      });
      return { xpEarned };
    }
  }

  async function completeMiniTest(
    itemId: string,
    skillScores: Partial<Record<CoreSkill, number>>
  ): Promise<void> {
    const auth = useAuthStore();
    if (auth.isDemoMode) {
      const rm = ensureDemoRoadmap();
      if (!rm) return;
      const idx = rm.items.findIndex((i) => i.id === itemId);
      if (idx >= 0) {
        rm.items[idx]!.status = 'COMPLETED';
      }

      const prev = auth.user?.estimatedBands;
      const nextBands = {
        listening: skillScores.LISTENING ?? prev?.listening ?? 5.5,
        reading: skillScores.READING ?? prev?.reading ?? 5.5,
        writing: skillScores.WRITING ?? prev?.writing ?? 5.5,
        speaking: skillScores.SPEAKING ?? prev?.speaking ?? 5.5,
      };
      const overall = calculateOverallBand(nextBands);

      if (auth.user) {
        auth.user = {
          ...auth.user,
          estimatedBands: { ...nextBands, overall },
        };
        localStorage.setItem('ielts_dev_demo_user', JSON.stringify(auth.user));
      }

      const weights = computeSkillWeights({
        LISTENING: nextBands.listening,
        READING: nextBands.reading,
        WRITING: nextBands.writing,
        SPEAKING: nextBands.speaking,
      });

      const miniNode = rm.items[idx];
      const nextWeek = (miniNode?.weekNumber ?? 2) + 1;
      const kept = rm.items.filter((i) => i.weekNumber < nextWeek || i.status !== 'LOCKED');
      const adapted =
        nextWeek <= rm.totalWeeks
          ? buildRoadmapItemsPlan({
              totalWeeks: rm.totalWeeks,
              dailyMinutes: rm.dailyMinutes,
              skillWeights: weights,
              startingWeek: nextWeek,
              markFirstCurrent: true,
            }).map((it, k) => ({
              ...it,
              id: `demo-adapted-${nextWeek}-${k}`,
              contentItemId: null,
            }))
          : [];

      rm.items = [...kept, ...adapted];
      rm.skillWeights = weights;
      rm.lastAdaptedAt = new Date().toISOString();
      localStorage.setItem(DEMO_ROADMAP_KEY, JSON.stringify(rm));
      roadmap.value = { ...rm };
      return;
    }

    const res = await apiFetch<{ roadmap: RoadmapData }>(
      `/api/roadmap/mini-test/${itemId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ skillScores }),
      }
    );
    roadmap.value = res.roadmap;
  }

  async function syncPendingAttempts(): Promise<number> {
    const auth = useAuthStore();
    if (auth.isDemoMode) return 0;
    const pending = await getPendingAttempts();
    let synced = 0;
    for (const item of pending) {
      try {
        await apiFetch('/api/attempts', {
          method: 'POST',
          body: JSON.stringify(item),
        });
        await removePendingAttempt(item.clientAttemptId);
        synced += 1;
      } catch {
        break;
      }
    }
    return synced;
  }

  return {
    roadmap,
    dashboard,
    loading,
    fetchRoadmap,
    fetchDashboard,
    submitAttempt,
    completeMiniTest,
    syncPendingAttempts,
  };
});
