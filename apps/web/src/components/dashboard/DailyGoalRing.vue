<script setup lang="ts">
import { computed } from 'vue';
import { Award } from 'lucide-vue-next';

const props = defineProps<{
  todayMinutes: number;
  dailyGoalMinutes: number;
  xp: number;
  level: number;
}>();

const radius = 26;
const circumference = 2 * Math.PI * radius;

const progressPct = computed(() =>
  Math.min(100, Math.round((props.todayMinutes / Math.max(1, props.dailyGoalMinutes)) * 100))
);

const strokeDashoffset = computed(
  () => circumference - (progressPct.value / 100) * circumference
);

const levelProgressPct = computed(() => props.xp % 100);
</script>

<template>
  <section
    class="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
  >
    <!-- Kunlik maqsad halqasi -->
    <div class="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg class="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          :r="radius"
          fill="none"
          stroke-width="6"
          class="stroke-slate-100 dark:stroke-slate-800"
        />
        <circle
          cx="32"
          cy="32"
          :r="radius"
          fill="none"
          stroke-width="6"
          stroke-linecap="round"
          class="stroke-blue-600 transition-all duration-500"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="strokeDashoffset"
        />
      </svg>
      <span class="absolute text-xs font-black tabular-nums">{{ progressPct }}%</span>
    </div>

    <div class="min-w-0 flex-1 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-extrabold">Kunlik maqsad halqasi</p>
        <span
          class="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
        >
          <Award class="h-3.5 w-3.5" />
          {{ level }}-daraja
        </span>
      </div>

      <p class="text-xs text-slate-500 dark:text-slate-400">
        Bugun: {{ todayMinutes }} / {{ dailyGoalMinutes }} daqiqa
      </p>

      <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          class="h-full rounded-full bg-amber-500 transition-all"
          :style="{ width: `${levelProgressPct}%` }"
        />
      </div>
    </div>
  </section>
</template>
