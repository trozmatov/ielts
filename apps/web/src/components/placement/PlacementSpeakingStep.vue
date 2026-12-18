<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { Mic, Square, CheckCircle2, Clock, Play } from 'lucide-vue-next';
import BaseButton from '@/components/common/BaseButton.vue';

const props = defineProps<{
  part1: Array<{ id: string; question: string }>;
  part2: {
    title: string;
    bullets: string[];
    prepSeconds: number;
    speakSeconds: number;
  };
}>();

const emit = defineEmits<{
  completed: [
    payload: {
      part1Answers: Array<{ questionId: string; durationSec: number; note?: string }>;
      part2CueCard: { durationSec: number; note?: string };
    },
  ];
}>();

const stage = ref<'PART1' | 'PART2_PREP' | 'PART2_SPEAK' | 'DONE'>('PART1');
const part1Index = ref(0);
const isRecording = ref(false);
const recordSeconds = ref(0);
const prepSecondsLeft = ref(props.part2.prepSeconds);
const speakSecondsLeft = ref(props.part2.speakSeconds);
const micError = ref('');

const part1Records = ref<Array<{ questionId: string; durationSec: number; note?: string }>>([]);
const part2Duration = ref(0);

let mediaRecorder: MediaRecorder | null = null;
let mediaStream: MediaStream | null = null;
let intervalId: number | null = null;

const currentPart1Question = computed(() => props.part1[part1Index.value] ?? null);

function clearTimer() {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
}

function stopMediaStream() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  mediaRecorder = null;
}

async function startRecording(onTick?: () => void) {
  micError.value = '';
  recordSeconds.value = 0;
  isRecording.value = true;

  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorder.start();
    }
  } catch {
    micError.value = 'Mikrofonga ruxsat berilmadi — taymer rejimida davom ettirilmoqda.';
  }

  clearTimer();
  intervalId = window.setInterval(() => {
    recordSeconds.value += 1;
    onTick?.();
  }, 1000);
}

function stopRecording() {
  clearTimer();
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  stopMediaStream();
  isRecording.value = false;
}

async function togglePart1Recording() {
  if (!isRecording.value) {
    await startRecording();
    return;
  }
  const duration = Math.max(4, recordSeconds.value);
  stopRecording();
  if (currentPart1Question.value) {
    part1Records.value.push({
      questionId: currentPart1Question.value.id,
      durationSec: duration,
    });
  }
  if (part1Index.value + 1 < props.part1.length) {
    part1Index.value += 1;
  } else {
    beginPart2Prep();
  }
}

function skipPart1WithDemo() {
  if (isRecording.value) stopRecording();
  if (currentPart1Question.value) {
    part1Records.value.push({
      questionId: currentPart1Question.value.id,
      durationSec: 12,
      note: 'Tayyor audio simulyatsiya',
    });
  }
  if (part1Index.value + 1 < props.part1.length) {
    part1Index.value += 1;
  } else {
    beginPart2Prep();
  }
}

function beginPart2Prep() {
  clearTimer();
  stage.value = 'PART2_PREP';
  prepSecondsLeft.value = props.part2.prepSeconds;
  intervalId = window.setInterval(() => {
    if (prepSecondsLeft.value > 1) {
      prepSecondsLeft.value -= 1;
    } else {
      void beginPart2Speak();
    }
  }, 1000);
}

async function beginPart2Speak() {
  clearTimer();
  stage.value = 'PART2_SPEAK';
  speakSecondsLeft.value = props.part2.speakSeconds;
  await startRecording(() => {
    if (speakSecondsLeft.value > 1) {
      speakSecondsLeft.value -= 1;
    } else {
      finishPart2();
    }
  });
}

function finishPart2() {
  const duration = Math.max(15, recordSeconds.value);
  stopRecording();
  part2Duration.value = duration;
  stage.value = 'DONE';
  emit('completed', {
    part1Answers: part1Records.value,
    part2CueCard: { durationSec: duration },
  });
}

onBeforeUnmount(() => {
  clearTimer();
  stopMediaStream();
});
</script>

<template>
  <div class="space-y-4">
    <!-- Part 1 -->
    <div
      v-if="stage === 'PART1' && currentPart1Question"
      class="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex items-center justify-between text-xs font-bold text-blue-600">
        <span>Speaking Part 1 · Savol {{ part1Index + 1 }} / {{ part1.length }}</span>
        <span v-if="isRecording" class="text-rose-600 tabular-nums">
          ● {{ recordSeconds }}s
        </span>
      </div>

      <p class="text-base font-bold leading-snug text-slate-900 dark:text-white">
        {{ currentPart1Question.question }}
      </p>

      <p v-if="micError" class="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        {{ micError }}
      </p>

      <div class="flex flex-col gap-2.5">
        <BaseButton
          :variant="isRecording ? 'danger' : 'primary'"
          size="lg"
          full-width
          @click="togglePart1Recording"
        >
          <Square v-if="isRecording" class="h-4 w-4 fill-current" />
          <Mic v-else class="h-5 w-5" />
          <span>{{ isRecording ? 'To‘xtatish va keyingisi' : 'Javobni yozib olish' }}</span>
        </BaseButton>

        <button
          type="button"
          class="min-h-[42px] text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 cursor-pointer"
          @click="skipPart1WithDemo"
        >
          Mikrofonsiz davom ettirish (namuna bilan)
        </button>
      </div>
    </div>

    <!-- Part 2 Tayyorgarlik (1 daqiqa) -->
    <div
      v-else-if="stage === 'PART2_PREP'"
      class="space-y-4 rounded-3xl border border-blue-200 bg-white p-4 dark:border-blue-900 dark:bg-slate-900"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wide text-blue-600">
          Speaking Part 2 · Cue Card (Tayyorgarlik)
        </span>
        <span
          class="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 tabular-nums dark:bg-amber-950 dark:text-amber-300"
        >
          <Clock class="h-3.5 w-3.5" />
          {{ prepSecondsLeft }}s
        </span>
      </div>

      <div class="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
        <p class="text-sm font-extrabold">{{ part2.title }}</p>
        <p class="mt-2 text-xs font-semibold text-slate-500">You should say:</p>
        <ul class="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
          <li v-for="b in part2.bullets" :key="b">{{ b }}</li>
        </ul>
      </div>

      <BaseButton variant="primary" size="lg" full-width @click="beginPart2Speak">
        <Play class="h-4 w-4 fill-current" />
        <span>Tayyorman, gapirishni boshlash</span>
      </BaseButton>
    </div>

    <!-- Part 2 Gapirish (1 daqiqa) -->
    <div
      v-else-if="stage === 'PART2_SPEAK'"
      class="space-y-4 rounded-3xl border border-rose-200 bg-white p-4 dark:border-rose-900 dark:bg-slate-900"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-rose-600">● Yozib olinmoqda (Part 2)</span>
        <span class="rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-extrabold text-rose-700 tabular-nums dark:bg-rose-950 dark:text-rose-300">
          {{ speakSecondsLeft }}s qoldi
        </span>
      </div>

      <p class="text-sm font-bold">{{ part2.title }}</p>
      <ul class="list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
        <li v-for="b in part2.bullets" :key="b">{{ b }}</li>
      </ul>

      <p v-if="micError" class="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        {{ micError }}
      </p>

      <BaseButton variant="danger" size="lg" full-width @click="finishPart2">
        <Square class="h-4 w-4 fill-current" />
        <span>Gapirishni yakunlash</span>
      </BaseButton>
    </div>

    <!-- Speaking yakunlandi -->
    <div
      v-else
      class="flex items-center gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100"
    >
      <CheckCircle2 class="h-6 w-6 shrink-0 text-emerald-600" />
      <div>
        <p class="text-sm font-bold">Speaking bo‘limi yakunlandi</p>
        <p class="text-xs opacity-85">
          Part 1 ({{ part1Records.length }} savol) va Part 2 ({{ part2Duration }}s) saqlandi.
        </p>
      </div>
    </div>
  </div>
</template>
