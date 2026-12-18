<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  bands: {
    listening: number | null;
    reading: number | null;
    writing: number | null;
    speaking: number | null;
    overall: number | null;
  } | null;
  targetBand: number;
}>();

const bars = computed(() => [
  { key: 'L', label: 'Listening', value: props.bands?.listening ?? null },
  { key: 'R', label: 'Reading', value: props.bands?.reading ?? null },
  { key: 'W', label: 'Writing', value: props.bands?.writing ?? null },
  { key: 'S', label: 'Speaking', value: props.bands?.speaking ?? null },
]);
</script>

<template>
  <section
    class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
  >
    <div class="mb-3 flex items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-bold">4 ko‘nikma bo‘yicha daraja</h2>
        <p class="text-[11px] text-slate-400">
          Taxminiy band · Maqsad: {{ targetBand.toFixed(1) }}
        </p>
      </div>
      <span
        v-if="bands?.overall"
        class="rounded-2xl bg-blue-50 px-3 py-1 text-sm font-extrabold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
      >
        {{ bands.overall.toFixed(1) }}
      </span>
    </div>

    <div class="relative grid grid-cols-4 gap-3 pt-3">
      <div
        v-for="bar in bars"
        :key="bar.key"
        class="flex flex-col items-center gap-1.5"
      >
        <span class="text-xs font-extrabold tabular-nums text-slate-800 dark:text-slate-100">
          {{ bar.value !== null ? bar.value.toFixed(1) : '—' }}
        </span>
        <div
          class="flex h-24 w-full max-w-[44px] items-end overflow-hidden rounded-2xl bg-slate-100 p-1 dark:bg-slate-800"
        >
          <div
            class="w-full rounded-xl transition-all duration-500"
            :class="
              bar.value !== null && bar.value >= targetBand
                ? 'bg-emerald-500'
                : 'bg-blue-600'
            "
            :style="{
              height: bar.value ? `${Math.max(12, Math.round((bar.value / 9) * 100))}%` : '10%',
            }"
          />
        </div>
        <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {{ bar.label }}
        </span>
      </div>
    </div>
  </section>
</template>
