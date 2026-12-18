<script setup lang="ts">
import { computed } from 'vue';
import type { ListeningContentPayload, ListeningQuestion } from '@ielts/shared';
import { vibrateTap } from '@/lib/haptics';

const props = defineProps<{
  payload: ListeningContentPayload;
  question: ListeningQuestion;
  modelValue: string;
  locked?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const isTextAnswer = computed(
  () => props.payload.type === 'form_completion' || props.payload.type === 'dictation'
);
</script>

<template>
  <div class="space-y-4">
    <!-- Map Labelling interaktiv SVG xaritasi -->
    <div
      v-if="payload.type === 'map_labelling'"
      class="rounded-3xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mb-2 flex items-center justify-between px-1">
        <p class="text-xs font-bold text-slate-600 dark:text-slate-300">
          {{ payload.mapData.title }}
        </p>
        <span class="text-[11px] font-semibold text-blue-600">
          Xaritadan nuqtani tanlang
        </span>
      </div>

      <svg
        :viewBox="`0 0 ${payload.mapData.width} ${payload.mapData.height}`"
        class="w-full rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
      >
        <!-- Orientir obyektlar -->
        <g v-for="(lm, idx) in payload.mapData.landmarks" :key="idx">
          <rect
            :x="lm.x"
            :y="lm.y"
            :width="lm.w"
            :height="lm.h"
            rx="8"
            class="fill-slate-200 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600"
            stroke-width="1.5"
          />
          <text
            :x="lm.x + lm.w / 2"
            :y="lm.y + lm.h / 2 + 4"
            text-anchor="middle"
            class="fill-slate-700 text-[11px] font-bold dark:fill-slate-200"
          >
            {{ lm.label }}
          </text>
        </g>

        <!-- Tanlanadigan A-F nuqtalar -->
        <g
          v-for="pt in payload.mapData.points"
          :key="pt.label"
          class="cursor-pointer"
          @click="
            if (!locked) {
              vibrateTap();
              emit('update:modelValue', pt.label);
            }
          "
        >
          <circle
            :cx="pt.x"
            :cy="pt.y"
            r="17"
            :class="
              modelValue === pt.label
                ? 'fill-blue-600 stroke-white'
                : 'fill-amber-400 stroke-amber-700 hover:fill-amber-300'
            "
            stroke-width="2.5"
          />
          <text
            :x="pt.x"
            :y="pt.y + 5"
            text-anchor="middle"
            :class="
              modelValue === pt.label
                ? 'fill-white text-xs font-extrabold'
                : 'fill-slate-950 text-xs font-extrabold'
            "
          >
            {{ pt.label }}
          </text>
        </g>
      </svg>
    </div>

    <!-- Savol kartochkasi -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
          {{
            payload.type === 'form_completion'
              ? payload.formTitle
              : payload.title
          }}
          · Savol {{ question.order }}
        </p>
        <span
          v-if="question.wordLimit"
          class="rounded-xl bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
        >
          Ko‘pi bilan {{ question.wordLimit }} so‘z
        </span>
      </div>

      <p class="mt-2 text-base font-bold leading-snug text-slate-900 dark:text-white">
        {{ question.prompt }}
      </p>

      <!-- Form completion / Dictation input -->
      <div v-if="isTextAnswer || !question.options?.length" class="mt-4">
        <input
          :value="modelValue"
          type="text"
          :disabled="locked"
          autocomplete="off"
          autocapitalize="off"
          :placeholder="
            payload.type === 'dictation'
              ? 'Eshitgan so‘z(lar)ni yozing...'
              : 'Javobni yozing...'
          "
          class="min-h-[52px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 text-base font-semibold text-slate-900 outline-none focus:border-blue-600 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <!-- MCQ / Map points list -->
      <div v-else class="mt-4 space-y-2.5">
        <button
          v-for="opt in question.options"
          :key="opt.id"
          type="button"
          :disabled="locked"
          class="flex min-h-[50px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-2 text-left text-sm font-semibold transition cursor-pointer disabled:pointer-events-none"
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
            {{ opt.id }}
          </span>
          <span class="flex-1">{{ opt.text }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
