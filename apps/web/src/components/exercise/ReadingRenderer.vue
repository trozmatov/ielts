<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { FileText, Clock } from 'lucide-vue-next';
import type { ReadingContentPayload, ReadingQuestion } from '@ielts/shared';
import BottomSheet from '@/components/common/BottomSheet.vue';
import { vibrateTap } from '@/lib/haptics';

const props = defineProps<{
  payload: ReadingContentPayload;
  question: ReadingQuestion;
  modelValue: string;
  locked?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const passageOpen = ref(false);
const skimRemaining = ref<number | null>(null);
let skimTimer: number | null = null;

const isTextInput = computed(() => props.payload.type === 'sentence_completion');
const optionsList = computed(() => {
  if (props.question.options && props.question.options.length > 0) {
    return props.question.options;
  }
  if (props.payload.type === 'matching_headings') {
    return props.payload.headings;
  }
  if (props.payload.type === 'tfng') {
    return [
      { id: 'TRUE', text: 'TRUE' },
      { id: 'FALSE', text: 'FALSE' },
      { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
    ];
  }
  if (props.payload.type === 'ynng') {
    return [
      { id: 'YES', text: 'YES' },
      { id: 'NO', text: 'NO' },
      { id: 'NOT_GIVEN', text: 'NOT GIVEN' },
    ];
  }
  return [];
});

function startSkimCountdown() {
  if (skimTimer) window.clearInterval(skimTimer);
  if (props.payload.type !== 'skimming') {
    skimRemaining.value = null;
    return;
  }
  skimRemaining.value = props.payload.skimTimeLimitSec;
  skimTimer = window.setInterval(() => {
    if (skimRemaining.value !== null && skimRemaining.value > 0) {
      skimRemaining.value -= 1;
    } else if (skimTimer) {
      window.clearInterval(skimTimer);
    }
  }, 1000);
}

watch(
  () => props.payload.title,
  () => startSkimCountdown()
);

onMounted(() => startSkimCountdown());
onBeforeUnmount(() => {
  if (skimTimer) window.clearInterval(skimTimer);
});
</script>

<template>
  <div class="space-y-4">
    <!-- Matnni ochish tugmasi + Skimming taymeri -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
        @click="passageOpen = true"
      >
        <FileText class="h-4 w-4 shrink-0" />
        <span>Matnni o‘qish</span>
      </button>

      <div
        v-if="skimRemaining !== null"
        class="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl px-3 text-xs font-bold tabular-nums"
        :class="
          skimRemaining <= 15
            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
        "
      >
        <Clock class="h-3.5 w-3.5" />
        <span>Skimming: {{ skimRemaining }}s</span>
      </div>

      <span
        v-if="question.wordLimit"
        class="rounded-xl bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
      >
        Ko‘pi bilan {{ question.wordLimit }} so‘z
      </span>
    </div>

    <!-- Savol kartochkasi (bitta ekranda bitta savol) -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
        {{ payload.title }} · Savol {{ question.order }}
      </p>
      <p class="mt-2 text-base font-bold leading-snug text-slate-900 dark:text-white">
        {{ question.prompt }}
      </p>

      <!-- Gap-fill (Sentence completion) kiritish maydoni -->
      <div v-if="isTextInput || optionsList.length === 0" class="mt-4">
        <input
          :value="modelValue"
          type="text"
          :disabled="locked"
          autocomplete="off"
          autocapitalize="off"
          placeholder="Matndan aynan so‘z(lar)ni yozing..."
          class="min-h-[52px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 text-base font-semibold text-slate-900 outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <!-- Variantlar (TFNG / YNNG / Matching Headings / Skimming / Context Vocab) -->
      <div v-else class="mt-4 space-y-2.5">
        <button
          v-for="opt in optionsList"
          :key="opt.id"
          type="button"
          :disabled="locked"
          class="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-semibold transition cursor-pointer disabled:pointer-events-none"
          :class="
            modelValue === opt.id
              ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
          "
          @click="
            vibrateTap();
            emit('update:modelValue', opt.id);
          "
        >
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold"
            :class="
              modelValue === opt.id
                ? 'bg-blue-600 text-white'
                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
            "
          >
            {{ opt.id.length <= 4 ? opt.id : opt.id.slice(0, 1) }}
          </span>
          <span class="flex-1 leading-snug">{{ opt.text }}</span>
        </button>
      </div>
    </div>

    <!-- Matnni o'qish uchun BottomSheet -->
    <BottomSheet
      :open="passageOpen"
      :title="payload.title"
      @close="passageOpen = false"
    >
      <div class="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        <div v-for="para in payload.paragraphs" :key="para.label" class="space-y-1">
          <span
            class="inline-block rounded-lg bg-blue-100 px-2 py-0.5 text-xs font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
          >
            Paragraf {{ para.label }}
          </span>
          <p>{{ para.text }}</p>
        </div>
      </div>
    </BottomSheet>
  </div>
</template>
