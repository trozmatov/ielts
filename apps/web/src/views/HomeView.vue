<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  Flame,
  Zap,
  Calendar,
  Target,
  Play,
  Sparkles,
  CheckCircle2,
  Circle,
} from 'lucide-vue-next';
import { SKILL_SHORT_UZ } from '@ielts/shared';
import { useAuthStore } from '@/stores/auth';
import { useRoadmapStore } from '@/stores/roadmap';
import BaseButton from '@/components/common/BaseButton.vue';
import SkillBandChart from '@/components/dashboard/SkillBandChart.vue';
import DailyGoalRing from '@/components/dashboard/DailyGoalRing.vue';
import WeeklyReportCard from '@/components/dashboard/WeeklyReportCard.vue';

const router = useRouter();
const auth = useAuthStore();
const roadmapStore = useRoadmapStore();

onMounted(async () => {
  await roadmapStore.fetchDashboard();
});

const dash = computed(() => roadmapStore.dashboard);
const todayCompletedCount = computed(
  () => (dash.value?.todayPlan ?? []).filter((i) => i.status === 'COMPLETED').length
);
const todayTotalCount = computed(() => dash.value?.todayPlan.length ?? 0);

function openTodayNode(item: {
  id: string;
  skill: string;
  exerciseType: string;
  isVocabReview: boolean;
}) {
  if (item.isVocabReview) {
    void router.push('/vocab');
    return;
  }
  const skill = item.skill === 'LISTENING' ? 'LISTENING' : 'READING';
  void router.push(
    `/practice?skill=${skill}&type=${item.exerciseType}&roadmapItemId=${item.id}`
  );
}
</script>

<template>
  <div class="space-y-4">
    <!-- Salomlashish + Streak & XP -->
    <header class="flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Assalomu alaykum!
        </p>
        <h1 class="truncate text-xl font-extrabold text-slate-900 dark:text-white">
          {{ auth.user?.name || 'O‘quvchi' }}
        </h1>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <div
          class="flex items-center gap-1 rounded-2xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
        >
          <Flame class="h-4 w-4 text-amber-500" />
          <span>{{ dash?.streak.currentStreak ?? 0 }} kun</span>
        </div>
        <div
          class="flex items-center gap-1 rounded-2xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
        >
          <Zap class="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>{{ auth.user?.xp ?? 0 }} XP</span>
        </div>
      </div>
    </header>

    <!-- Asosiy CTA kartochkasi -->
    <section
      class="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-lg shadow-blue-600/20"
    >
      <div class="flex items-start justify-between gap-3">
        <div>
          <span
            class="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold"
          >
            <Target class="h-3.5 w-3.5" />
            Maqsad: Band {{ (auth.user?.targetBand ?? 6.5).toFixed(1) }}
          </span>
          <h2 class="mt-3 text-lg font-extrabold leading-snug">
            {{
              dash?.placementStatus === 'COMPLETED'
                ? 'Bugungi shaxsiy rejangiz tayyor'
                : 'Avval darajangizni o‘lchab olaylik'
            }}
          </h2>
          <p class="mt-1 text-xs text-blue-100">
            {{
              dash?.placementStatus === 'COMPLETED'
                ? 'Har kuni 3–5 ta qisqa mashq orqali maqsad ballga yaqinlashing.'
                : '25 daqiqalik Placement testdan so‘ng shaxsiy roadmap tuziladi.'
            }}
          </p>
        </div>
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <Sparkles class="h-5 w-5" />
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3 text-xs">
        <div class="flex items-center gap-1.5 text-blue-100">
          <Calendar class="h-4 w-4" />
          <span v-if="dash?.daysUntilExam !== null && dash?.daysUntilExam !== undefined">
            Imtihongacha {{ dash.daysUntilExam }} kun qoldi
          </span>
          <span v-else>Kunlik maqsad: {{ auth.user?.dailyMinutes ?? 20 }} daq</span>
        </div>

        <BaseButton
          variant="secondary"
          size="md"
          @click="router.push(dash?.continueTarget.route || '/placement')"
        >
          <Play class="h-4 w-4 fill-current" />
          <span>Davom ettirish</span>
        </BaseButton>
      </div>
    </section>

    <!-- Kunlik maqsad halqasi va daraja -->
    <DailyGoalRing
      :today-minutes="dash?.streak.todayMinutes ?? 0"
      :daily-goal-minutes="auth.user?.dailyMinutes ?? 20"
      :xp="auth.user?.xp ?? 0"
      :level="auth.user?.level ?? 1"
    />

    <!-- 4 ko'nikma grafigi -->
    <SkillBandChart
      :bands="auth.user?.estimatedBands ?? null"
      :target-band="auth.user?.targetBand ?? 6.5"
    />

    <!-- Haftalik o'sish hisoboti -->
    <WeeklyReportCard :weekly-report="dash?.weeklyReport ?? null" />

    <!-- Bugungi reja (3–5 ta kartochka) -->
    <section
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-sm font-bold">Bugungi reja</h2>
        <span class="text-xs font-semibold text-blue-600 dark:text-blue-400">
          {{ todayCompletedCount }} / {{ todayTotalCount }} bajarildi
        </span>
      </div>

      <div v-if="todayTotalCount === 0" class="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
        Bugungi reja Placement test tugagandan so‘ng avtomatik shakllanadi.
      </div>

      <div v-else class="space-y-2.5">
        <button
          v-for="item in dash?.todayPlan"
          :key="item.id"
          type="button"
          class="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer"
          :class="
            item.status === 'CURRENT'
              ? 'border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
              : 'border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
          "
          @click="openTodayNode(item)"
        >
          <div class="flex items-center gap-3 min-w-0">
            <CheckCircle2
              v-if="item.status === 'COMPLETED'"
              class="h-5 w-5 shrink-0 text-emerald-500"
            />
            <Circle
              v-else
              class="h-5 w-5 shrink-0"
              :class="item.status === 'CURRENT' ? 'text-blue-600' : 'text-slate-400'"
            />
            <div class="min-w-0">
              <p class="truncate text-sm font-bold">
                {{
                  item.isVocabReview
                    ? 'Lug‘at takrorlash (SM-2)'
                    : `${SKILL_SHORT_UZ[item.skill]}: ${item.exerciseType.replace('_', ' ')}`
                }}
              </p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                {{ item.isVocabReview ? '3 daqiqa' : '4–5 daqiqa' }}
              </p>
            </div>
          </div>

          <span
            class="shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold"
            :class="{
              'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300':
                item.status === 'COMPLETED',
              'bg-blue-600 text-white': item.status === 'CURRENT',
              'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300':
                item.status === 'LOCKED',
            }"
          >
            {{
              item.status === 'COMPLETED'
                ? 'Tayyor'
                : item.status === 'CURRENT'
                  ? 'Boshlash'
                  : 'Navbatda'
            }}
          </span>
        </button>
      </div>
    </section>
  </div>
</template>
