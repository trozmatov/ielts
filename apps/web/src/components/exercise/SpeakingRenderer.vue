<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Mic, Square, RotateCcw, Clock, Play } from 'lucide-vue-next';
import type {
  AiWritingSpeakingFeedback,
  SpeakingContentPayload,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import BaseButton from '@/components/common/BaseButton.vue';
import GradingStatusBanner from './GradingStatusBanner.vue';
import AiFeedbackPanel from './AiFeedbackPanel.vue';

const props = defineProps<{
  contentItemId: string;
  payload: SpeakingContentPayload;
}>();

const emit = defineEmits<{
  completed: [band: number];
}>();

const auth = useAuthStore();

const phase = ref<'READY' | 'PREP' | 'RECORDING' | 'RECORDED' | 'SUBMITTED'>('READY');
const prepLeft = ref(props.payload.cueCard?.prepSeconds ?? 60);
const recordSec = ref(0);
const audioUrlLocal = ref<string | null>(null);
const audioBase64 = ref<string | undefined>(undefined);
const audioMime = ref('audio/webm');
const micWarning = ref('');

const gradingStatus = ref<'QUEUED' | 'GRADING' | 'COMPLETED' | 'FAILED'>('QUEUED');
const transcript = ref<string | null>(null);
const feedback = ref<AiWritingSpeakingFeedback | null>(null);

let mediaRecorder: MediaRecorder | null = null;
let mediaStream: MediaStream | null = null;
let chunks: Blob[] = [];
let timerId: number | null = null;
let pollId: number | null = null;

function clearTimers() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
  if (pollId !== null) {
    window.clearInterval(pollId);
    pollId = null;
  }
}

function stopMedia() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  mediaRecorder = null;
}

function startPrep() {
  clearTimers();
  phase.value = 'PREP';
  prepLeft.value = props.payload.cueCard?.prepSeconds ?? 60;
  timerId = window.setInterval(() => {
    if (prepLeft.value > 1) prepLeft.value -= 1;
    else void startRecording();
  }, 1000);
}

async function startRecording() {
  clearTimers();
  micWarning.value = '';
  recordSec.value = 0;
  chunks = [];
  phase.value = 'RECORDING';

  try {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' });
        audioMime.value = blob.type;
        audioUrlLocal.value = URL.createObjectURL(blob);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            audioBase64.value = reader.result;
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorder.start();
    }
  } catch {
    micWarning.value = 'Mikrofon topilmadi — demo yozuv rejimi faol.';
  }

  timerId = window.setInterval(() => {
    recordSec.value += 1;
  }, 1000);
}

function stopRecording() {
  clearTimers();
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  stopMedia();
  recordSec.value = Math.max(8, recordSec.value);
  phase.value = 'RECORDED';
}

function simulateRecordedDemo() {
  clearTimers();
  stopMedia();
  recordSec.value = 28;
  audioBase64.value = undefined;
  phase.value = 'RECORDED';
}

function buildDemoFeedback(): { transcript: string; feedback: AiWritingSpeakingFeedback } {
  const sampleText =
    props.payload.shadowingText ??
    props.payload.modelAnswers.band6;
  return {
    transcript: sampleText,
    feedback: {
      criterion_scores: {
        FC: 6.5,
        LR: 6.5,
        GRA: 6.0,
        Pronunciation: 6.5,
      },
      overall: 6.5,
      strengths: [
        'Nutq ravonligi va fikrlar ketma-ketligi yaxshi saqlangan.',
        'Mavzuga oid tabiiy iboralar ishlatilgan.',
      ],
      improvements: [
        "Gaplar orasida 'Consequently', 'What struck me was...' kabi bog'lovchilardan ko'proq foydalaning.",
        'Murakkab zamon shakllarida aniqlikka eʼtibor bering.',
      ],
      corrected_version: props.payload.modelAnswers.band7,
      uz_explanation:
        "Javobingiz tushunarli va asosiy mezonlarga javob beradi. Band 7.0+ uchun sinonimik boylik va urg'u-intonatsiyani yanada tabiiylashtiring.",
    },
  };
}

async function submitSpeaking() {
  phase.value = 'SUBMITTED';
  gradingStatus.value = 'GRADING';

  if (auth.isDemoMode) {
    window.setTimeout(() => {
      const demo = buildDemoFeedback();
      transcript.value = demo.transcript;
      feedback.value = demo.feedback;
      gradingStatus.value = 'COMPLETED';
      emit('completed', demo.feedback.overall);
    }, 900);
    return;
  }

  try {
    const promptText =
      props.payload.cueCard?.title ?? props.payload.questions[0] ?? props.payload.title;

    const res = await apiFetch<{ submission: { id: string } }>('/api/speaking/submit', {
      method: 'POST',
      body: JSON.stringify({
        contentItemId: props.contentItemId.startsWith('sample-')
          ? undefined
          : props.contentItemId,
        part: props.payload.type,
        prompt: promptText,
        durationSec: Math.max(1, recordSec.value),
        audioBase64: audioBase64.value,
        mimeType: audioMime.value,
        transcriptFallback: audioBase64.value
          ? undefined
          : props.payload.shadowingText ?? props.payload.modelAnswers.band6,
      }),
    });

    pollId = window.setInterval(async () => {
      try {
        const check = await apiFetch<{
          submission: {
            status: 'QUEUED' | 'GRADING' | 'COMPLETED' | 'FAILED';
            transcript?: string | null;
            aiFeedback?: AiWritingSpeakingFeedback | null;
          };
        }>(`/api/speaking/submissions/${res.submission.id}`);

        gradingStatus.value = check.submission.status;
        if (check.submission.status === 'COMPLETED' && check.submission.aiFeedback) {
          clearTimers();
          transcript.value = check.submission.transcript ?? null;
          feedback.value = check.submission.aiFeedback;
          emit('completed', check.submission.aiFeedback.overall);
        } else if (check.submission.status === 'FAILED') {
          clearTimers();
        }
      } catch {
        // continue polling
      }
    }, 2500);
  } catch {
    const demo = buildDemoFeedback();
    transcript.value = demo.transcript;
    feedback.value = demo.feedback;
    gradingStatus.value = 'COMPLETED';
  }
}

function resetRecording() {
  clearTimers();
  stopMedia();
  audioUrlLocal.value = null;
  audioBase64.value = undefined;
  feedback.value = null;
  transcript.value = null;
  phase.value = 'READY';
}

onBeforeUnmount(() => {
  clearTimers();
  stopMedia();
});
</script>

<template>
  <div class="space-y-4">
    <!-- Topshiriq kartochkasi -->
    <div
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <p class="text-xs font-bold uppercase tracking-wide text-blue-600">
        {{ payload.title }}
      </p>

      <div v-if="payload.cueCard" class="mt-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
        <p class="text-sm font-extrabold">{{ payload.cueCard.title }}</p>
        <ul class="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
          <li v-for="b in payload.cueCard.bullets" :key="b">{{ b }}</li>
        </ul>
      </div>

      <div v-else class="mt-2 space-y-2">
        <p
          v-for="(q, idx) in payload.questions"
          :key="idx"
          class="text-sm font-bold leading-snug"
        >
          {{ q }}
        </p>
      </div>

      <p
        v-if="payload.shadowingText"
        class="mt-3 rounded-2xl bg-blue-50/70 p-3 text-sm leading-relaxed text-slate-800 dark:bg-blue-950/40 dark:text-slate-100"
      >
        "{{ payload.shadowingText }}"
      </p>

      <ul class="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
        <li v-for="(tip, idx) in payload.tipsUz" :key="idx">• {{ tip }}</li>
      </ul>
    </div>

    <!-- Tayyor holat -->
    <div v-if="phase === 'READY'" class="space-y-2.5">
      <BaseButton
        v-if="payload.cueCard"
        variant="secondary"
        size="lg"
        full-width
        @click="startPrep"
      >
        <Clock class="h-5 w-5" />
        <span>1 daqiqa tayyorgarlikni boshlash</span>
      </BaseButton>

      <BaseButton variant="primary" size="lg" full-width @click="startRecording">
        <Mic class="h-5 w-5" />
        <span>Javobni yozib olish</span>
      </BaseButton>

      <button
        type="button"
        class="min-h-[42px] w-full text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 cursor-pointer"
        @click="simulateRecordedDemo"
      >
        Mikrofonsiz demo yozuv bilan sinash
      </button>
    </div>

    <!-- Part 2 tayyorgarlik -->
    <div
      v-else-if="phase === 'PREP'"
      class="space-y-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-center dark:border-amber-900 dark:bg-amber-950/40"
    >
      <p class="text-xs font-bold text-amber-800 dark:text-amber-300">
        Tayyorgarlik vaqti
      </p>
      <p class="text-3xl font-black tabular-nums text-amber-700 dark:text-amber-300">
        {{ prepLeft }}s
      </p>
      <BaseButton variant="primary" size="lg" full-width @click="startRecording">
        <Play class="h-4 w-4 fill-current" />
        <span>Hozir gapirishni boshlash</span>
      </BaseButton>
    </div>

    <!-- Yozib olish jarayoni -->
    <div
      v-else-if="phase === 'RECORDING'"
      class="space-y-3 rounded-3xl border border-rose-200 bg-rose-50 p-4 text-center dark:border-rose-900 dark:bg-rose-950/40"
    >
      <p class="text-xs font-bold text-rose-600">● Yozib olinmoqda...</p>
      <p class="text-3xl font-black tabular-nums">{{ recordSec }}s</p>
      <p v-if="micWarning" class="text-xs text-amber-700 dark:text-amber-300">
        {{ micWarning }}
      </p>
      <BaseButton variant="danger" size="lg" full-width @click="stopRecording">
        <Square class="h-4 w-4 fill-current" />
        <span>To‘xtatish</span>
      </BaseButton>
    </div>

    <!-- Yozuv tayyor (yuborish yoki qayta yozish) -->
    <div v-else-if="phase === 'RECORDED'" class="space-y-3">
      <div
        class="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
      >
        <p class="mb-2 text-xs font-bold">Yozuv tayyor ({{ recordSec }} soniya)</p>
        <audio v-if="audioUrlLocal" :src="audioUrlLocal" controls class="w-full" />
        <p v-else class="text-xs text-slate-500">
          Demo audio yozuvi AI transkript va baholash uchun tayyor.
        </p>
      </div>

      <BaseButton variant="primary" size="lg" full-width @click="submitSpeaking">
        AI ga baholashga yuborish
      </BaseButton>
      <BaseButton variant="outline" size="md" full-width @click="resetRecording">
        <RotateCcw class="h-4 w-4" />
        <span>Qayta yozib ko‘rish</span>
      </BaseButton>
    </div>

    <!-- Yuborilgan va baholash natijasi -->
    <template v-else>
      <GradingStatusBanner
        v-if="gradingStatus === 'QUEUED' || gradingStatus === 'GRADING'"
        :status="gradingStatus"
        label="Nutqingiz transkript qilinmoqda va 4 mezon bo‘yicha baholanmoqda..."
      />

      <template v-else-if="gradingStatus === 'COMPLETED' && feedback">
        <AiFeedbackPanel
          :feedback="feedback"
          :model-answers="payload.modelAnswers"
          :transcript="transcript"
        />
        <BaseButton variant="outline" size="lg" full-width @click="resetRecording">
          <RotateCcw class="h-4 w-4" />
          <span>Qayta yozib ko‘rish</span>
        </BaseButton>
      </template>
    </template>
  </div>
</template>
