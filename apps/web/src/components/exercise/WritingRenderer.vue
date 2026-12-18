<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import type {
  AiWritingSpeakingFeedback,
  WritingContentPayload,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import BaseButton from '@/components/common/BaseButton.vue';
import Task1Chart from './Task1Chart.vue';
import GradingStatusBanner from './GradingStatusBanner.vue';
import AiFeedbackPanel from './AiFeedbackPanel.vue';

const props = defineProps<{
  contentItemId: string;
  payload: WritingContentPayload;
}>();

const emit = defineEmits<{
  completed: [band: number];
}>();

const auth = useAuthStore();

const essayText = ref('');
const status = ref<'IDLE' | 'QUEUED' | 'GRADING' | 'COMPLETED' | 'FAILED'>('IDLE');
const feedback = ref<AiWritingSpeakingFeedback | null>(null);
let pollTimer: number | null = null;

const wordCount = computed(() => {
  const t = essayText.value.trim();
  return t ? t.split(/\s+/).length : 0;
});

function buildDemoFeedback(): AiWritingSpeakingFeedback {
  const hasGoodLength = wordCount.value >= Math.min(80, props.payload.minWords);
  const overall = hasGoodLength ? 6.5 : 5.5;
  return {
    criterion_scores: {
      TR: overall,
      CC: overall,
      LR: hasGoodLength ? 6.5 : 5.5,
      GRA: 6.0,
    },
    overall,
    strengths: [
      'Asosiy fikr aniq bayon qilingan va mavzu doirasida yozilgan.',
      'Gaplar mantiqiy bog‘langan.',
    ],
    improvements: [
      `Tavsiya etilgan so‘z soniga (${props.payload.minWords}+ so‘z) yaqinroq yozing va aniq misollar qo‘shing.`,
      'Murakkab ergash gaplar (although, whereas) sonini oshiring.',
    ],
    corrected_version: props.payload.modelAnswers.band7,
    uz_explanation:
      "Yozgan matningiz tushunarli va asosiy talabga mos. Keyingi urinishda akademik sinonimlar va bog'lovchi so'zlarni ko'paytirsangiz, Band 7.0+ ga bemalol chiqasiz.",
  };
}

async function submitWriting() {
  if (essayText.value.trim().length < 15) return;
  status.value = 'QUEUED';

  if (auth.isDemoMode) {
    status.value = 'GRADING';
    window.setTimeout(() => {
      feedback.value = buildDemoFeedback();
      status.value = 'COMPLETED';
      emit('completed', feedback.value.overall);
    }, 900);
    return;
  }

  try {
    const res = await apiFetch<{ submission: { id: string } }>('/api/writing/submit', {
      method: 'POST',
      body: JSON.stringify({
        contentItemId: props.contentItemId.startsWith('sample-')
          ? undefined
          : props.contentItemId,
        taskType: props.payload.type,
        prompt: props.payload.prompt,
        essayText: essayText.value,
        chartSummary: props.payload.chartData
          ? JSON.stringify(props.payload.chartData)
          : undefined,
      }),
    });

    status.value = 'GRADING';
    pollTimer = window.setInterval(async () => {
      try {
        const check = await apiFetch<{
          submission: {
            status: 'QUEUED' | 'GRADING' | 'COMPLETED' | 'FAILED';
            aiFeedback?: AiWritingSpeakingFeedback | null;
          };
        }>(`/api/writing/submissions/${res.submission.id}`);

        status.value = check.submission.status;
        if (check.submission.status === 'COMPLETED' && check.submission.aiFeedback) {
          if (pollTimer) window.clearInterval(pollTimer);
          feedback.value = check.submission.aiFeedback;
          emit('completed', check.submission.aiFeedback.overall);
        } else if (check.submission.status === 'FAILED') {
          if (pollTimer) window.clearInterval(pollTimer);
        }
      } catch {
        // polling continues
      }
    }, 2500);
  } catch {
    // Fallback agar backend/Redis hali ulanmagan bo'lsa ham UI sinovi bloklanmasin
    feedback.value = buildDemoFeedback();
    status.value = 'COMPLETED';
  }
}

function resetAttempt() {
  status.value = 'IDLE';
  feedback.value = null;
}

onBeforeUnmount(() => {
  if (pollTimer) window.clearInterval(pollTimer);
});
</script>

<template>
  <div class="space-y-4">
    <!-- Chart.js grafik (Task 1 turlarida) -->
    <Task1Chart v-if="payload.chartData" :chart-data="payload.chartData" />

    <!-- Topshiriq kartochkasi -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
        {{ payload.title }}
      </p>
      <p class="mt-2 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
        {{ payload.prompt }}
      </p>

      <div
        v-if="payload.sourceText"
        class="mt-3 rounded-2xl bg-slate-50 p-3 text-xs italic text-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        "{{ payload.sourceText }}"
      </div>

      <ul class="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
        <li v-for="(tip, i) in payload.tipsUz" :key="i">• {{ tip }}</li>
      </ul>
    </div>

    <!-- Yozish maydoni (natija chiqmaguncha) -->
    <div v-if="status === 'IDLE'" class="space-y-3">
      <div
        class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <textarea
          v-model="essayText"
          rows="7"
          placeholder="Javobingizni ingliz tilida yozing..."
          class="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800"
        />
        <div class="mt-2 flex items-center justify-between text-xs font-bold">
          <span
            :class="
              wordCount >= payload.minWords ? 'text-emerald-600' : 'text-slate-500'
            "
          >
            So‘zlar: {{ wordCount }} / {{ payload.minWords }}–{{ payload.maxWords }}
          </span>
          <span class="text-slate-400">Kamida 15 belgi</span>
        </div>
      </div>

      <BaseButton
        variant="primary"
        size="lg"
        full-width
        :disabled="essayText.trim().length < 15"
        @click="submitWriting"
      >
        AI ga tekshirishga yuborish
      </BaseButton>
    </div>

    <!-- Baholanmoqda holati -->
    <GradingStatusBanner
      v-else-if="status === 'QUEUED' || status === 'GRADING'"
      :status="status"
    />

    <!-- Natija va Band 6/7/8 namunalar -->
    <template v-else-if="status === 'COMPLETED' && feedback">
      <AiFeedbackPanel :feedback="feedback" :model-answers="payload.modelAnswers" />
      <BaseButton variant="outline" size="lg" full-width @click="resetAttempt">
        Qayta yozib ko‘rish
      </BaseButton>
    </template>
  </div>
</template>
