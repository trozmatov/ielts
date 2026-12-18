<script setup lang="ts">
import { ref } from 'vue';
import { CheckCircle2, AlertTriangle, Sparkles } from 'lucide-vue-next';
import type { AiWritingSpeakingFeedback, ModelAnswers } from '@ielts/shared';

defineProps<{
  feedback: AiWritingSpeakingFeedback;
  modelAnswers?: ModelAnswers;
  transcript?: string | null;
}>();

const activeBandTab = ref<'band6' | 'band7' | 'band8'>('band7');
</script>

<template>
  <div class="space-y-4">
    <!-- Umumiy baho va 4 mezon -->
    <div
      class="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-white shadow-md"
    >
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xs font-semibold text-blue-100">AI IELTS Bahosi</p>
          <p class="mt-1 text-3xl font-black">Band {{ feedback.overall.toFixed(1) }}</p>
        </div>
        <Sparkles class="h-7 w-7 text-amber-300" />
      </div>

      <div class="mt-3 grid grid-cols-2 gap-2">
        <div
          v-for="(score, criterion) in feedback.criterion_scores"
          :key="criterion"
          class="flex items-center justify-between rounded-2xl bg-white/15 px-3 py-2 text-xs font-bold"
        >
          <span>{{ criterion }}</span>
          <span>{{ Number(score).toFixed(1) }}</span>
        </div>
      </div>
    </div>

    <!-- Speaking transkripti (agar mavjud bo'lsa) -->
    <div
      v-if="transcript"
      class="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold text-slate-500">Nutq transkripti (STT):</p>
      <p class="mt-1 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
        "{{ transcript }}"
      </p>
    </div>

    <!-- O'zbekcha diagnostik tahlil -->
    <div
      class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
        O‘zbekcha tahlil
      </p>
      <p class="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {{ feedback.uz_explanation }}
      </p>
    </div>

    <!-- Kuchli tomonlar va yaxshilash -->
    <div class="grid grid-cols-1 gap-3">
      <div
        class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30"
      >
        <p class="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 class="h-4 w-4" />
          <span>Kuchli tomonlar</span>
        </p>
        <ul class="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
          <li v-for="(s, idx) in feedback.strengths" :key="idx">{{ s }}</li>
        </ul>
      </div>

      <div
        class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/30"
      >
        <p class="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
          <AlertTriangle class="h-4 w-4" />
          <span>Yaxshilash tavsiyalari</span>
        </p>
        <ul class="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
          <li v-for="(imp, idx) in feedback.improvements" :key="idx">{{ imp }}</li>
        </ul>
      </div>
    </div>

    <!-- Tuzatilgan yaxshilangan versiya -->
    <div
      class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold text-slate-500">Yaxshilangan namuna (tuzatilgan):</p>
      <p class="mt-1.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
        {{ feedback.corrected_version }}
      </p>
    </div>

    <!-- Band 6 / 7 / 8 namuna javoblar -->
    <div
      v-if="modelAnswers"
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="mb-2.5 text-xs font-bold">Band 6 / 7 / 8 namuna javoblar</p>
      <div class="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          v-for="tab in (['band6', 'band7', 'band8'] as const)"
          :key="tab"
          type="button"
          class="min-h-[38px] rounded-xl text-xs font-bold transition cursor-pointer"
          :class="
            activeBandTab === tab
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300'
          "
          @click="activeBandTab = tab"
        >
          {{ tab === 'band6' ? 'Band 6' : tab === 'band7' ? 'Band 7' : 'Band 8' }}
        </button>
      </div>
      <p class="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
        {{ modelAnswers[activeBandTab] }}
      </p>
    </div>
  </div>
</template>
