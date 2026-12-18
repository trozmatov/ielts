<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BookOpen, Headphones, PenTool, Mic, Play, Sparkles } from 'lucide-vue-next';
import {
  CORE_SKILLS,
  SKILL_SHORT_UZ,
  type CoreSkill,
  type ListeningContentPayload,
  type ReadingContentPayload,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useRoadmapStore } from '@/stores/roadmap';
import { useUiStore } from '@/stores/ui';
import { SAMPLE_EXERCISES, type PoolExerciseItem } from '@/data/sampleContent';
import {
  SPEAKING_SAMPLES,
  WRITING_SAMPLES,
  type SpeakingSampleItem,
  type WritingSampleItem,
} from '@/data/writingSpeakingSamples';
import SkeletonCard from '@/components/common/SkeletonCard.vue';
import ExerciseShell from '@/components/exercise/ExerciseShell.vue';
import FeedbackSheet from '@/components/exercise/FeedbackSheet.vue';
import StickyAudioPlayer from '@/components/exercise/StickyAudioPlayer.vue';
import ReadingRenderer from '@/components/exercise/ReadingRenderer.vue';
import ListeningRenderer from '@/components/exercise/ListeningRenderer.vue';
import WritingRenderer from '@/components/exercise/WritingRenderer.vue';
import SpeakingRenderer from '@/components/exercise/SpeakingRenderer.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const roadmapStore = useRoadmapStore();
const ui = useUiStore();

const selectedSkill = ref<'ALL' | CoreSkill>('ALL');
const loadingExercise = ref(false);

const activeItem = ref<PoolExerciseItem | null>(null);
const activeWriting = ref<WritingSampleItem | null>(null);
const activeSpeaking = ref<SpeakingSampleItem | null>(null);
const activeRoadmapItemId = ref<string | null>(null);
const questionIdx = ref(0);
const userAnswer = ref('');
const recordedAnswers = ref<Record<string, string>>({});
const startedAtMs = ref<number>(Date.now());
const feedbackOpen = ref(false);
const examMode = ref(false);
const correctCount = ref(0);

function buildSampleWavDataUri(): string {
  const sampleRate = 8000;
  const durationSec = 1.5;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const freq = t < 0.75 ? 440 : 523.25;
    const env = Math.min(1, t * 10) * Math.max(0, 1 - t / durationSec);
    view.setInt16(44 + i * 2, Math.floor(Math.sin(2 * Math.PI * freq * t) * 0.25 * env * 32767), true);
  }
  let bin = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

const fallbackWavUrl = computed(() => buildSampleWavDataUri());

const activeQuestions = computed(() => activeItem.value?.payload.questions ?? []);
const currentQuestion = computed(() => activeQuestions.value[questionIdx.value] ?? null);

const isAnswerCorrect = computed(() => {
  if (!currentQuestion.value) return false;
  const normalize = (v: string) =>
    v.trim().toLowerCase().replace(/\s+/g, ' ');
  return normalize(userAnswer.value) === normalize(currentQuestion.value.correctAnswer);
});

async function startExercise(
  skill: CoreSkill,
  preferredType?: string,
  roadmapItemId?: string | null
) {
  activeRoadmapItemId.value = roadmapItemId ?? null;

  if (skill === 'WRITING') {
    activeWriting.value =
      WRITING_SAMPLES.find((w) => !preferredType || w.payload.type === preferredType) ??
      WRITING_SAMPLES[0]!;
    return;
  }

  if (skill === 'SPEAKING') {
    activeSpeaking.value =
      SPEAKING_SAMPLES.find((s) => !preferredType || s.payload.type === preferredType) ??
      SPEAKING_SAMPLES[0]!;
    return;
  }

  loadingExercise.value = true;
  try {
    let loaded: PoolExerciseItem | null = null;
    if (!auth.isDemoMode) {
      try {
        const params = new URLSearchParams({ skill });
        if (preferredType) params.set('type', preferredType);
        const res = await apiFetch<{ item: PoolExerciseItem }>(
          `/api/content/next?${params.toString()}`
        );
        loaded = res.item;
      } catch {
        loaded = null;
      }
    }

    if (!loaded) {
      loaded =
        SAMPLE_EXERCISES.find(
          (item) =>
            item.skill === skill && (!preferredType || item.type === preferredType)
        ) ??
        SAMPLE_EXERCISES.find((item) => item.skill === skill) ??
        null;
    }

    if (!loaded) {
      ui.showToast('Mos mashq topilmadi', 'error');
      return;
    }

    activeItem.value = loaded;
    questionIdx.value = 0;
    userAnswer.value = '';
    recordedAnswers.value = {};
    startedAtMs.value = Date.now();
    feedbackOpen.value = false;
    correctCount.value = 0;
  } finally {
    loadingExercise.value = false;
  }
}

function submitCurrentAnswer() {
  if (currentQuestion.value) {
    recordedAnswers.value[currentQuestion.value.id] = userAnswer.value;
  }
  if (isAnswerCorrect.value) {
    correctCount.value += 1;
  }
  feedbackOpen.value = true;
}

async function handleContinue() {
  feedbackOpen.value = false;
  if (questionIdx.value + 1 < activeQuestions.value.length) {
    questionIdx.value += 1;
    userAnswer.value = '';
  } else if (activeItem.value) {
    const total = activeQuestions.value.length;
    const elapsedSec = Math.max(10, Math.round((Date.now() - startedAtMs.value) / 1000));
    const res = await roadmapStore.submitAttempt({
      contentItemId: activeItem.value.id,
      roadmapItemId: activeRoadmapItemId.value,
      skill: activeItem.value.skill,
      answers: recordedAnswers.value,
      scoreRaw: correctCount.value,
      scoreMax: total,
      timeSec: elapsedSec,
    });
    const cameFromRoadmap = Boolean(activeRoadmapItemId.value);
    activeItem.value = null;
    activeRoadmapItemId.value = null;
    ui.showToast(
      `Mashq yakunlandi! ${correctCount.value}/${total} to‘g‘ri · +${res.xpEarned} XP`,
      'success'
    );
    if (cameFromRoadmap) {
      await router.push('/roadmap');
    }
  }
}

function handleWritingOrSpeakingDone(band: number) {
  ui.showToast(`AI baholash yakunlandi! Band ${band.toFixed(1)} · +25 XP`, 'success');
}

async function handleReport(reason: string) {
  if (activeItem.value && !auth.isDemoMode && !activeItem.value.id.startsWith('sample-')) {
    await apiFetch(`/api/content/${activeItem.value.id}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }).catch(() => undefined);
  }
  ui.showToast(`Shikoyat yuborildi (${reason})`, 'info');
}

onMounted(() => {
  const qSkill = route.query.skill;
  const qType = typeof route.query.type === 'string' ? route.query.type : undefined;
  const qRoadmapId =
    typeof route.query.roadmapItemId === 'string' ? route.query.roadmapItemId : null;
  if (
    qSkill === 'READING' ||
    qSkill === 'LISTENING' ||
    qSkill === 'WRITING' ||
    qSkill === 'SPEAKING'
  ) {
    void startExercise(qSkill, qType, qRoadmapId);
  }
});

const exerciseCatalog = [
  {
    skill: 'READING' as const,
    type: 'tfng',
    title: 'Reading: True / False / Not Given',
    desc: 'Vertical Farming in Dense Cities · Band 6.5',
    icon: BookOpen,
  },
  {
    skill: 'READING' as const,
    type: 'sentence_completion',
    title: 'Reading: Sentence Completion (Gap-fill)',
    desc: 'Bio-Inspired Cooling Architecture · Band 6.0',
    icon: BookOpen,
  },
  {
    skill: 'LISTENING' as const,
    type: 'map_labelling',
    title: 'Listening: Map Labelling (SVG Xarita)',
    desc: 'Greenfield Eco-Park Orientation · Band 6.5',
    icon: Headphones,
  },
  {
    skill: 'LISTENING' as const,
    type: 'form_completion',
    title: 'Listening: Form Completion',
    desc: 'City Library Room Booking · Band 6.0',
    icon: Headphones,
  },
  {
    skill: 'WRITING' as const,
    type: 'task1_full',
    title: 'Writing: Task 1 (Chart.js Grafik)',
    desc: 'Grafikni tahlil qilish + AI baho + Band 6/7/8',
    icon: PenTool,
  },
  {
    skill: 'WRITING' as const,
    type: 'task2_full',
    title: 'Writing: Task 2 Insho',
    desc: '4 mezon (TR/CC/LR/GRA) + tuzatilgan namuna',
    icon: PenTool,
  },
  {
    skill: 'WRITING' as const,
    type: 'paraphrase',
    title: 'Writing Micro: Parafraz qilish',
    desc: 'Savolni sinonimlar bilan qayta yozish',
    icon: PenTool,
  },
  {
    skill: 'SPEAKING' as const,
    type: 'part2_cue_card',
    title: 'Speaking: Part 2 Cue Card',
    desc: 'MediaRecorder + Transkript + AI baho (FC/LR/GRA/P)',
    icon: Mic,
  },
  {
    skill: 'SPEAKING' as const,
    type: 'part1',
    title: 'Speaking: Part 1 Qisqa javoblar',
    desc: 'Kundalik mavzular + Band 6/7/8 namunalar',
    icon: Mic,
  },
  {
    skill: 'SPEAKING' as const,
    type: 'shadowing',
    title: 'Speaking: Shadowing (Eshit-takrorla)',
    desc: 'Talaffuz va ritm mashqi',
    icon: Mic,
  },
];

const filteredCatalog = computed(() =>
  selectedSkill.value === 'ALL'
    ? exerciseCatalog
    : exerciseCatalog.filter((c) => c.skill === selectedSkill.value)
);
</script>

<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-xl font-extrabold">Mashqlar</h1>
      <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        4 ta ko‘nikma bo‘yicha 3–7 daqiqalik micro-lesson‘lar
      </p>
    </div>

    <!-- Ko'nikma filtrlari -->
    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        class="min-h-[42px] shrink-0 rounded-2xl px-3.5 text-xs font-bold transition cursor-pointer"
        :class="
          selectedSkill === 'ALL'
            ? 'bg-blue-600 text-white'
            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        "
        @click="selectedSkill = 'ALL'"
      >
        Barchasi
      </button>
      <button
        v-for="s in CORE_SKILLS"
        :key="s"
        type="button"
        class="min-h-[42px] shrink-0 rounded-2xl px-3.5 text-xs font-bold transition cursor-pointer"
        :class="
          selectedSkill === s
            ? 'bg-blue-600 text-white'
            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        "
        @click="selectedSkill = s"
      >
        {{ SKILL_SHORT_UZ[s] }}
      </button>
    </div>

    <div v-if="loadingExercise" class="space-y-3">
      <SkeletonCard :lines="3" />
      <SkeletonCard :lines="2" />
    </div>

    <template v-else>
      <div
        class="flex items-center justify-between gap-3 rounded-3xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/30"
      >
        <div class="min-w-0">
          <span
            class="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white"
          >
            <Sparkles class="h-3 w-3" />
            Barcha 4 ko‘nikma faol
          </span>
          <p class="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
            Reading · Listening · Writing · Speaking
          </p>
        </div>
      </div>

      <!-- Mashqlar ro'yxati -->
      <div class="space-y-2.5">
        <button
          v-for="item in filteredCatalog"
          :key="`${item.skill}-${item.type}`"
          type="button"
          class="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          @click="startExercise(item.skill, item.type)"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400"
            >
              <component :is="item.icon" class="h-5 w-5" />
            </div>
            <div class="min-w-0">
              <p class="truncate text-sm font-bold text-slate-900 dark:text-white">
                {{ item.title }}
              </p>
              <p class="truncate text-xs text-slate-500 dark:text-slate-400">
                {{ item.desc }}
              </p>
            </div>
          </div>

          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white"
          >
            <Play class="h-4 w-4 fill-current" />
          </span>
        </button>
      </div>
    </template>

    <!-- Reading & Listening oynasi -->
    <ExerciseShell
      v-if="activeItem && currentQuestion"
      :current-step="questionIdx + 1"
      :total-steps="activeQuestions.length"
      :title="activeItem.skill === 'READING' ? 'Reading' : 'Listening'"
      :timer-text="`Band ${activeItem.band.toFixed(1)}`"
      :xp="10"
      :cta-disabled="!userAnswer.trim()"
      cta-label="Tekshirish"
      @close="
        activeItem = null;
        feedbackOpen = false;
      "
      @submit="submitCurrentAnswer"
    >
      <ReadingRenderer
        v-if="activeItem.skill === 'READING'"
        :payload="activeItem.payload as ReadingContentPayload"
        :question="currentQuestion"
        v-model="userAnswer"
        :locked="feedbackOpen"
      />

      <template v-else>
        <div class="flex justify-end">
          <button
            type="button"
            class="min-h-[38px] rounded-xl border px-3 text-xs font-semibold cursor-pointer"
            :class="
              examMode
                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            "
            @click="examMode = !examMode"
          >
            {{ examMode ? 'Imtihon rejimi (1x): YOQ' : 'Imtihon rejimi (1x)' }}
          </button>
        </div>

        <ListeningRenderer
          :payload="activeItem.payload as ListeningContentPayload"
          :question="currentQuestion"
          v-model="userAnswer"
          :locked="feedbackOpen"
        />
      </template>

      <template v-if="activeItem.skill === 'LISTENING'" #sticky-extra>
        <StickyAudioPlayer
          :src="activeItem.audioUrl || fallbackWavUrl"
          :title="activeItem.payload.title"
          :exam-mode="examMode"
        />
      </template>
    </ExerciseShell>

    <!-- Writing oynasi -->
    <ExerciseShell
      v-if="activeWriting"
      :current-step="1"
      :total-steps="1"
      title="Writing"
      :timer-text="`Band ${activeWriting.payload.band.toFixed(1)}`"
      :xp="25"
      :show-cta="false"
      @close="activeWriting = null"
    >
      <WritingRenderer
        :content-item-id="activeWriting.id"
        :payload="activeWriting.payload"
        @completed="handleWritingOrSpeakingDone"
      />
    </ExerciseShell>

    <!-- Speaking oynasi -->
    <ExerciseShell
      v-if="activeSpeaking"
      :current-step="1"
      :total-steps="1"
      title="Speaking"
      :timer-text="`Band ${activeSpeaking.payload.band.toFixed(1)}`"
      :xp="25"
      :show-cta="false"
      @close="activeSpeaking = null"
    >
      <SpeakingRenderer
        :content-item-id="activeSpeaking.id"
        :payload="activeSpeaking.payload"
        @completed="handleWritingOrSpeakingDone"
      />
    </ExerciseShell>

    <!-- Darhol FeedbackSheet -->
    <FeedbackSheet
      :visible="Boolean(activeItem && currentQuestion && feedbackOpen)"
      :is-correct="isAnswerCorrect"
      :correct-answer="currentQuestion?.correctAnswer"
      :explanation-uz="currentQuestion?.explanationUz || ''"
      :xp-earned="10"
      :continue-label="
        questionIdx + 1 < activeQuestions.length ? 'Keyingi savol' : 'Yakunlash'
      "
      @continue="handleContinue"
      @report="handleReport"
    />
  </div>
</template>
