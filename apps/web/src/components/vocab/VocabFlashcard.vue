<script setup lang="ts">
import { ref, watch } from 'vue';
import { Volume2, RotateCw } from 'lucide-vue-next';
import type { VocabCardPublic } from '@ielts/shared';
import { vibrateTap } from '@/lib/haptics';

const props = defineProps<{
  card: VocabCardPublic;
}>();

const emit = defineEmits<{
  rate: [quality: number];
}>();

const flipped = ref(false);

watch(
  () => props.card.id,
  () => {
    flipped.value = false;
  }
);

function speakWord(e: Event) {
  e.stopPropagation();
  vibrateTap();

  if (props.card.audioUrl) {
    const audio = new Audio(props.card.audioUrl);
    void audio.play().catch(() => undefined);
    return;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(props.card.word);
    utter.lang = 'en-GB';
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  }
}

const sm2Buttons = [
  { quality: 1, label: 'Qayta', sub: '1 kun', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900' },
  { quality: 3, label: 'Qiyin', sub: 'Tez orada', cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900' },
  { quality: 4, label: 'Yaxshi', sub: 'O‘rtacha', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900' },
  { quality: 5, label: 'Oson', sub: 'Uzoqroq', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900' },
] as const;
</script>

<template>
  <div class="space-y-4">
    <!-- Ag'dariladigan kartochka -->
    <div
      role="button"
      tabindex="0"
      class="flex min-h-[280px] flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
      @click="
        vibrateTap();
        flipped = !flipped;
      "
    >
      <div class="flex items-center justify-between gap-2">
        <span
          class="rounded-xl bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
        >
          {{ card.topic }} · {{ card.cefr }}
        </span>

        <button
          type="button"
          aria-label="Talaffuzni eshitish"
          class="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-blue-600 hover:bg-blue-50 dark:bg-slate-800 dark:text-blue-400 cursor-pointer"
          @click="speakWord"
        >
          <Volume2 class="h-5 w-5" />
        </button>
      </div>

      <!-- Old tomoni -->
      <div v-if="!flipped" class="my-6 text-center">
        <p class="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          {{ card.word }}
        </p>
        <p v-if="card.ipa" class="mt-2 text-sm font-medium text-slate-500">
          {{ card.ipa }} · {{ card.partOfSpeech }}
        </p>
        <p class="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
          <RotateCw class="h-3.5 w-3.5" />
          <span>Tarjima va misolni ko‘rish uchun bosing</span>
        </p>
      </div>

      <!-- Orqa tomoni -->
      <div v-else class="my-3 space-y-3">
        <div>
          <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
            O‘zbekcha tarjima
          </p>
          <p class="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
            {{ card.translationUz }}
          </p>
        </div>

        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {{ card.definitionEn }}
        </p>

        <div class="rounded-2xl bg-slate-50 p-3 text-xs italic text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
          "{{ card.exampleEn }}"
        </div>

        <div v-if="card.collocations.length > 0" class="flex flex-wrap gap-1.5">
          <span
            v-for="col in card.collocations"
            :key="col"
            class="rounded-xl bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
          >
            {{ col }}
          </span>
        </div>
      </div>

      <p class="text-center text-[11px] text-slate-400">
        {{ flipped ? 'Eslab qolish darajangizni belgilang' : 'Old tomoni' }}
      </p>
    </div>

    <!-- SM-2 baholash tugmalari (bosh barmoq zonasi) -->
    <div class="grid grid-cols-4 gap-2">
      <button
        v-for="btn in sm2Buttons"
        :key="btn.quality"
        type="button"
        class="flex min-h-[58px] flex-col items-center justify-center rounded-2xl border px-1 transition active:scale-95 cursor-pointer"
        :class="btn.cls"
        @click="
          vibrateTap();
          emit('rate', btn.quality);
        "
      >
        <span class="text-xs font-extrabold">{{ btn.label }}</span>
        <span class="mt-0.5 text-[10px] opacity-80">{{ btn.sub }}</span>
      </button>
    </div>
  </div>
</template>
