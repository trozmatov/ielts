<script setup lang="ts">
import { TrendingUp } from 'lucide-vue-next';

defineProps<{
  weeklyReport?: {
    totalAttempts: number;
    bySkill: Record<string, { attempts: number; avgPct: number }>;
  } | null;
}>();

const skillNames: Record<string, string> = {
  LISTENING: 'Listening',
  READING: 'Reading',
  WRITING: 'Writing',
  SPEAKING: 'Speaking',
};
</script>

<template>
  <section
    class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <TrendingUp class="h-4 w-4 text-emerald-600" />
        <h2 class="text-sm font-bold">Haftalik hisobot</h2>
      </div>
      <span class="text-xs font-semibold text-slate-500">
        {{ weeklyReport?.totalAttempts ?? 0 }} ta mashq
      </span>
    </div>

    <div class="grid grid-cols-2 gap-2">
      <div
        v-for="(label, key) in skillNames"
        :key="key"
        class="rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/70"
      >
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-slate-600 dark:text-slate-300">{{ label }}</span>
          <span class="font-extrabold text-emerald-600">
            {{ weeklyReport?.bySkill?.[key]?.avgPct ?? 0 }}%
          </span>
        </div>
        <p class="mt-0.5 text-[11px] text-slate-400">
          {{ weeklyReport?.bySkill?.[key]?.attempts ?? 0 }} ta urinish
        </p>
      </div>
    </div>
  </section>
</template>
