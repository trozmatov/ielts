<script setup lang="ts">
import { ref, watch } from 'vue';
import { CheckCircle2, XCircle, Flag, Zap } from 'lucide-vue-next';
import BaseButton from '@/components/common/BaseButton.vue';
import { vibrateError, vibrateSuccess } from '@/lib/haptics';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    isCorrect: boolean;
    explanationUz: string;
    correctAnswer?: string;
    xpEarned?: number;
    continueLabel?: string;
  }>(),
  {
    xpEarned: 10,
    continueLabel: 'Davom etish',
  }
);

const emit = defineEmits<{
  continue: [];
  report: [reason: string];
}>();

const reportOpen = ref(false);
const reportSent = ref(false);

const reportReasons = [
  { id: 'WRONG_ANSWER_KEY', label: "To'g'ri javob kaliti xato" },
  { id: 'UNCLEAR_QUESTION', label: 'Savol tushunarsiz' },
  { id: 'AUDIO_ISSUE', label: 'Audio sifati yomon' },
  { id: 'TYPO_OR_GRAMMAR', label: 'Matnda imlo xatosi bor' },
];

watch(
  () => props.visible,
  (val) => {
    if (val) {
      reportOpen.value = false;
      reportSent.value = false;
      if (props.isCorrect) {
        vibrateSuccess();
      } else {
        vibrateError();
      }
    }
  }
);

function submitReport(reasonId: string) {
  reportSent.value = true;
  reportOpen.value = false;
  emit('report', reasonId);
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-x-0 bottom-0 z-[55] border-t px-4 pt-4 shadow-2xl safe-pb transition-transform"
    :class="
      isCorrect
        ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-50'
        : 'animate-shake-soft border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-50'
    "
  >
    <div class="mx-auto max-w-lg space-y-3">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <CheckCircle2
            v-if="isCorrect"
            class="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
          <XCircle
            v-else
            class="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400"
          />
          <div>
            <p class="text-base font-bold">
              {{ isCorrect ? "Barakalla! To'g'ri javob" : "Bu safar noto'g'ri" }}
            </p>
            <p
              v-if="isCorrect && xpEarned > 0"
              class="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300"
            >
              <Zap class="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              +{{ xpEarned }} XP qo'shildi
            </p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold opacity-80 hover:opacity-100 cursor-pointer"
          :class="
            isCorrect
              ? 'hover:bg-emerald-100 dark:hover:bg-emerald-900'
              : 'hover:bg-rose-100 dark:hover:bg-rose-900'
          "
          :disabled="reportSent"
          @click="reportOpen = !reportOpen"
        >
          <Flag class="h-3.5 w-3.5" />
          <span>{{ reportSent ? 'Yuborildi' : 'Xato bor' }}</span>
        </button>
      </div>

      <p
        v-if="!isCorrect && correctAnswer"
        class="rounded-xl bg-white/80 px-3 py-2 text-sm dark:bg-slate-900/60"
      >
        <span class="font-semibold">To'g'ri javob:</span> {{ correctAnswer }}
      </p>

      <p class="text-sm leading-relaxed opacity-95">
        {{ explanationUz }}
      </p>

      <!-- "Xato bor" sabablarini tanlash -->
      <div
        v-if="reportOpen"
        class="grid grid-cols-1 gap-1.5 rounded-2xl bg-white/90 p-2.5 dark:bg-slate-900/90"
      >
        <p class="px-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Muammo nimada?
        </p>
        <button
          v-for="item in reportReasons"
          :key="item.id"
          type="button"
          class="min-h-[42px] rounded-xl px-3 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          @click="submitReport(item.id)"
        >
          {{ item.label }}
        </button>
      </div>

      <BaseButton
        :variant="isCorrect ? 'primary' : 'danger'"
        size="lg"
        full-width
        @click="emit('continue')"
      >
        {{ continueLabel }}
      </BaseButton>
    </div>
    </div>
  </Teleport>
</template>
