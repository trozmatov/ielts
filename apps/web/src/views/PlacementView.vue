<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, FileText, PauseCircle, Sparkles } from 'lucide-vue-next';
import {
  PLACEMENT_SECTIONS,
  PLACEMENT_SECTION_LABELS_UZ,
  nextAdaptiveBand,
  pickNextAdaptiveQuestion,
  type PlacementAnswersState,
  type PlacementSection,
} from '@ielts/shared';
import { useAuthStore } from '@/stores/auth';
import { usePlacementStore } from '@/stores/placement';
import { useUiStore } from '@/stores/ui';
import { vibrateTap } from '@/lib/haptics';
import BaseButton from '@/components/common/BaseButton.vue';
import BottomSheet from '@/components/common/BottomSheet.vue';
import SkeletonCard from '@/components/common/SkeletonCard.vue';
import StickyAudioPlayer from '@/components/exercise/StickyAudioPlayer.vue';
import PlacementSpeakingStep from '@/components/placement/PlacementSpeakingStep.vue';
import PlacementResultCard from '@/components/placement/PlacementResultCard.vue';

const router = useRouter();
const auth = useAuthStore();
const placement = usePlacementStore();
const ui = useUiStore();

const currentSection = ref<PlacementSection>('GRAMMAR_VOCAB');
const answers = ref<PlacementAnswersState>({
  grammarVocab: [],
  listening: {},
  reading: {},
  writingText: '',
  speaking: { part1Answers: [] },
});

// Grammar & Vocab (15 adaptiv savol)
const TOTAL_GV_QUESTIONS = 15;
const currentGvBand = ref(5.5);
const selectedGvOption = ref('');

// Listening (2 bo'lim, 10 savol)
const listeningIdx = ref(0);
const currentListeningInput = ref('');

// Reading (2 matn, 10 savol)
const readingIdx = ref(0);
const currentReadingInput = ref('');
const readingSheetOpen = ref(false);

// Speaking
const speakingDone = ref(false);

function buildToneWav(): string {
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
    const freq = t < 0.75 ? 440 : 587.33;
    view.setInt16(44 + i * 2, Math.floor(Math.sin(2 * Math.PI * freq * t) * 0.22 * 32767), true);
  }
  let bin = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

const sampleWav = computed(() => buildToneWav());

// Grammar & Vocab joriy savoli
const answeredGvIds = computed(
  () => new Set(answers.value.grammarVocab.map((g) => g.questionId))
);

const currentGvQuestion = computed(() =>
  pickNextAdaptiveQuestion(
    placement.bank.grammarVocab,
    currentGvBand.value,
    answeredGvIds.value
  )
);

// Listening savollari ro'yxati
const allListeningQuestions = computed(() =>
  placement.bank.listening.flatMap((sec, secIdx) =>
    sec.questions.map((q) => ({ ...q, sectionTitle: sec.title, hint: sec.transcriptHint, secIdx }))
  )
);
const currentListeningQ = computed(
  () => allListeningQuestions.value[listeningIdx.value] ?? null
);

// Reading savollari ro'yxati
const allReadingQuestions = computed(() =>
  placement.bank.reading.flatMap((passage, pIdx) =>
    passage.questions.map((q) => ({
      ...q,
      passageTitle: passage.title,
      paragraphs: passage.paragraphs,
      pIdx,
    }))
  )
);
const currentReadingQ = computed(
  () => allReadingQuestions.value[readingIdx.value] ?? null
);

const writingWordCount = computed(() => {
  const t = answers.value.writingText.trim();
  return t ? t.split(/\s+/).length : 0;
});

const sectionIndex = computed(() => PLACEMENT_SECTIONS.indexOf(currentSection.value));
const overallProgressPct = computed(() => {
  if (placement.completedResult) return 100;
  const base = sectionIndex.value * 20;
  if (currentSection.value === 'GRAMMAR_VOCAB') {
    return Math.round(base + (answers.value.grammarVocab.length / TOTAL_GV_QUESTIONS) * 20);
  }
  if (currentSection.value === 'LISTENING') {
    return Math.round(base + (listeningIdx.value / Math.max(1, allListeningQuestions.value.length)) * 20);
  }
  if (currentSection.value === 'READING') {
    return Math.round(base + (readingIdx.value / Math.max(1, allReadingQuestions.value.length)) * 20);
  }
  if (currentSection.value === 'WRITING') return 75;
  return 90;
});

function hydrateFromSession() {
  if (!placement.session) return;
  const s = placement.session;
  currentSection.value = s.currentSection;
  answers.value = {
    grammarVocab: s.answers?.grammarVocab ?? [],
    listening: s.answers?.listening ?? {},
    reading: s.answers?.reading ?? {},
    writingText: s.answers?.writingText ?? '',
    speaking: s.answers?.speaking ?? { part1Answers: [] },
  };

  if (answers.value.grammarVocab.length > 0) {
    const last = answers.value.grammarVocab[answers.value.grammarVocab.length - 1]!;
    currentGvBand.value = nextAdaptiveBand(last.band, last.isCorrect);
  }

  const lKeys = Object.keys(answers.value.listening);
  listeningIdx.value = Math.min(
    lKeys.length,
    Math.max(0, allListeningQuestions.value.length - 1)
  );
  if (currentListeningQ.value) {
    currentListeningInput.value =
      answers.value.listening[currentListeningQ.value.id] ?? '';
  }

  const rKeys = Object.keys(answers.value.reading);
  readingIdx.value = Math.min(
    rKeys.length,
    Math.max(0, allReadingQuestions.value.length - 1)
  );
  if (currentReadingQ.value) {
    currentReadingInput.value =
      answers.value.reading[currentReadingQ.value.id] ?? '';
  }
}

onMounted(async () => {
  await placement.fetchCurrent();
  await placement.startOrResume();
  hydrateFromSession();
});

async function pauseAndExit() {
  await placement.saveProgress(currentSection.value, answers.value);
  ui.showToast('Placement test saqlandi. Keyinroq davom ettirishingiz mumkin.', 'info');
  await router.push('/');
}

async function submitGvStep() {
  if (!currentGvQuestion.value || !selectedGvOption.value) return;
  const q = currentGvQuestion.value;
  const isCorrect = selectedGvOption.value === q.correctAnswer;

  answers.value.grammarVocab.push({
    questionId: q.id,
    band: q.band,
    answer: selectedGvOption.value,
    isCorrect,
  });

  currentGvBand.value = nextAdaptiveBand(q.band, isCorrect);
  selectedGvOption.value = '';

  if (answers.value.grammarVocab.length >= TOTAL_GV_QUESTIONS || !currentGvQuestion.value) {
    currentSection.value = 'LISTENING';
  }
  await placement.saveProgress(currentSection.value, answers.value);
}

async function submitListeningStep() {
  const q = currentListeningQ.value;
  if (!q || !currentListeningInput.value.trim()) return;

  answers.value.listening[q.id] = currentListeningInput.value.trim();

  if (listeningIdx.value + 1 < allListeningQuestions.value.length) {
    listeningIdx.value += 1;
    const nextQ = allListeningQuestions.value[listeningIdx.value];
    currentListeningInput.value = nextQ ? (answers.value.listening[nextQ.id] ?? '') : '';
  } else {
    currentSection.value = 'READING';
  }
  await placement.saveProgress(currentSection.value, answers.value);
}

async function submitReadingStep() {
  const q = currentReadingQ.value;
  if (!q || !currentReadingInput.value.trim()) return;

  answers.value.reading[q.id] = currentReadingInput.value.trim();

  if (readingIdx.value + 1 < allReadingQuestions.value.length) {
    readingIdx.value += 1;
    const nextQ = allReadingQuestions.value[readingIdx.value];
    currentReadingInput.value = nextQ ? (answers.value.reading[nextQ.id] ?? '') : '';
  } else {
    currentSection.value = 'WRITING';
  }
  await placement.saveProgress(currentSection.value, answers.value);
}

async function submitWritingStep() {
  if (writingWordCount.value < 20) return;
  currentSection.value = 'SPEAKING';
  await placement.saveProgress(currentSection.value, answers.value);
}

async function handleSpeakingDone(payload: {
  part1Answers: Array<{ questionId: string; durationSec: number; note?: string }>;
  part2CueCard: { durationSec: number; note?: string };
}) {
  answers.value.speaking = payload;
  speakingDone.value = true;
  await placement.saveProgress('SPEAKING', answers.value);
}

async function finishPlacement() {
  await placement.completePlacement(answers.value);
  ui.showToast('Darajangiz aniqlandi va Roadmap tuzildi!', 'success');
}

const canClickCta = computed(() => {
  if (currentSection.value === 'GRAMMAR_VOCAB') return Boolean(selectedGvOption.value);
  if (currentSection.value === 'LISTENING') return Boolean(currentListeningInput.value.trim());
  if (currentSection.value === 'READING') return Boolean(currentReadingInput.value.trim());
  if (currentSection.value === 'WRITING') return writingWordCount.value >= 20;
  return speakingDone.value;
});

async function handleCtaClick() {
  vibrateTap();
  if (currentSection.value === 'GRAMMAR_VOCAB') return submitGvStep();
  if (currentSection.value === 'LISTENING') return submitListeningStep();
  if (currentSection.value === 'READING') return submitReadingStep();
  if (currentSection.value === 'WRITING') return submitWritingStep();
  return finishPlacement();
}
</script>

<template>
  <div
    class="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
  >
    <!-- Header -->
    <header
      class="border-b border-slate-200 bg-white px-3 py-2.5 safe-pt dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mx-auto flex max-w-lg items-center gap-2">
        <button
          type="button"
          aria-label="Orqaga"
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          @click="pauseAndExit"
        >
          <ArrowLeft class="h-5 w-5" />
        </button>

        <div class="min-w-0 flex-1">
          <div class="mb-1 flex items-center justify-between gap-2 text-xs font-bold">
            <span class="truncate text-blue-600">
              {{
                placement.completedResult
                  ? 'Placement Natijasi'
                  : PLACEMENT_SECTION_LABELS_UZ[currentSection]
              }}
            </span>
            <span class="shrink-0 tabular-nums text-slate-500">
              {{ overallProgressPct }}%
            </span>
          </div>
          <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              class="h-full rounded-full bg-blue-600 transition-all duration-300"
              :style="{ width: `${overallProgressPct}%` }"
            />
          </div>
        </div>

        <button
          v-if="!placement.completedResult"
          type="button"
          class="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-[11px] font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          @click="pauseAndExit"
        >
          <PauseCircle class="h-3.5 w-3.5" />
          <span>Keyinroq davom ettirish</span>
        </button>
      </div>
    </header>

    <!-- Kontent -->
    <main class="flex-1 overflow-y-auto px-4 py-5">
      <div class="mx-auto max-w-lg space-y-4">
        <SkeletonCard v-if="placement.loading && !placement.completedResult" :lines="4" />

        <!-- Natija ekrani -->
        <PlacementResultCard
          v-else-if="placement.completedResult"
          :result="placement.completedResult"
          :target-band="auth.user?.targetBand ?? 7.0"
          @go-roadmap="router.push('/roadmap')"
        />

        <!-- 1. GRAMMAR & VOCABULARY (15 adaptiv savol) -->
        <section
          v-else-if="currentSection === 'GRAMMAR_VOCAB' && currentGvQuestion"
          class="space-y-4"
        >
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="text-slate-500">
              Savol {{ answers.grammarVocab.length + 1 }} / {{ TOTAL_GV_QUESTIONS }}
            </span>
            <span
              class="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
            >
              <Sparkles class="h-3.5 w-3.5" />
              Adaptiv daraja: {{ currentGvBand.toFixed(1) }}
            </span>
          </div>

          <div
            class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p class="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              {{ currentGvQuestion.topic }}
            </p>
            <p class="mt-2 text-base font-bold leading-snug">
              {{ currentGvQuestion.prompt }}
            </p>

            <div class="mt-4 space-y-2.5">
              <button
                v-for="opt in currentGvQuestion.options"
                :key="opt.id"
                type="button"
                class="flex min-h-[50px] w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-sm font-semibold transition cursor-pointer"
                :class="
                  selectedGvOption === opt.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
                "
                @click="
                  vibrateTap();
                  selectedGvOption = opt.id;
                "
              >
                <span
                  class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold"
                  :class="
                    selectedGvOption === opt.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                  "
                >
                  {{ opt.id }}
                </span>
                <span>{{ opt.text }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 2. LISTENING (2 audio, 10 savol) -->
        <section
          v-else-if="currentSection === 'LISTENING' && currentListeningQ"
          class="space-y-4"
        >
          <div class="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>{{ currentListeningQ.sectionTitle }}</span>
            <span class="tabular-nums">
              {{ listeningIdx + 1 }} / {{ allListeningQuestions.length }}
            </span>
          </div>

          <div
            class="rounded-2xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-slate-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-200"
          >
            <p class="font-bold text-blue-700 dark:text-blue-300">Audio matni (yordamchi):</p>
            <p class="mt-1 leading-relaxed">{{ currentListeningQ.hint }}</p>
          </div>

          <div
            class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p class="text-base font-bold leading-snug">{{ currentListeningQ.prompt }}</p>

            <div v-if="currentListeningQ.kind === 'form_completion'" class="mt-4">
              <input
                v-model="currentListeningInput"
                type="text"
                placeholder="Eshitgan javobingizni yozing..."
                class="min-h-[52px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 text-base font-semibold outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div v-else class="mt-4 space-y-2.5">
              <button
                v-for="opt in currentListeningQ.options"
                :key="opt.id"
                type="button"
                class="flex min-h-[50px] w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-sm font-semibold cursor-pointer"
                :class="
                  currentListeningInput === opt.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60'
                "
                @click="currentListeningInput = opt.id"
              >
                <span class="font-extrabold">{{ opt.id }}.</span>
                <span>{{ opt.text }}</span>
              </button>
            </div>
          </div>
        </section>

        <!-- 3. READING (2 matn, 10 savol) -->
        <section
          v-else-if="currentSection === 'READING' && currentReadingQ"
          class="space-y-4"
        >
          <div class="flex items-center justify-between gap-2">
            <button
              type="button"
              class="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
              @click="readingSheetOpen = true"
            >
              <FileText class="h-4 w-4" />
              <span>{{ currentReadingQ.passageTitle }}</span>
            </button>
            <span class="text-xs font-bold tabular-nums text-slate-500">
              {{ readingIdx + 1 }} / {{ allReadingQuestions.length }}
            </span>
          </div>

          <div
            class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p class="text-base font-bold leading-snug">{{ currentReadingQ.prompt }}</p>

            <div v-if="currentReadingQ.kind === 'gap_fill'" class="mt-4">
              <input
                v-model="currentReadingInput"
                type="text"
                placeholder="Matndan so‘z(lar)ni yozing..."
                class="min-h-[52px] w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 text-base font-semibold outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div v-else class="mt-4 space-y-2.5">
              <button
                v-for="opt in currentReadingQ.options"
                :key="opt.id"
                type="button"
                class="flex min-h-[50px] w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-sm font-semibold cursor-pointer"
                :class="
                  currentReadingInput === opt.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60'
                "
                @click="currentReadingInput = opt.id"
              >
                <span>{{ opt.text }}</span>
              </button>
            </div>
          </div>

          <BottomSheet
            :open="readingSheetOpen"
            :title="currentReadingQ.passageTitle"
            @close="readingSheetOpen = false"
          >
            <div class="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              <div v-for="p in currentReadingQ.paragraphs" :key="p.label">
                <span class="mr-1.5 font-extrabold text-blue-600">[{{ p.label }}]</span>
                <span>{{ p.text }}</span>
              </div>
            </div>
          </BottomSheet>
        </section>

        <!-- 4. WRITING (120-150 so'z) -->
        <section v-else-if="currentSection === 'WRITING'" class="space-y-4">
          <div
            class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <p class="text-xs font-bold text-blue-600">{{ placement.bank.writing.title }}</p>
            <p class="mt-2 text-sm font-semibold leading-relaxed">
              {{ placement.bank.writing.prompt }}
            </p>

            <textarea
              v-model="answers.writingText"
              rows="7"
              placeholder="Fikringizni ingliz tilida yozing (120–150 so‘z tavsiya etiladi)..."
              class="mt-4 w-full rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800"
            />

            <div class="mt-2 flex items-center justify-between text-xs font-bold">
              <span
                :class="
                  writingWordCount >= 120 && writingWordCount <= 160
                    ? 'text-emerald-600'
                    : 'text-slate-500'
                "
              >
                So‘zlar soni: {{ writingWordCount }} / 120–150
              </span>
              <span class="text-slate-400">Kamida 20 so‘z</span>
            </div>
          </div>
        </section>

        <!-- 5. SPEAKING (Part 1 + Part 2 Cue Card) -->
        <section v-else-if="currentSection === 'SPEAKING'" class="space-y-4">
          <PlacementSpeakingStep
            :part1="placement.bank.speaking.part1"
            :part2="placement.bank.speaking.part2"
            @completed="handleSpeakingDone"
          />
        </section>
      </div>
    </main>

    <!-- Sticky Listening Audio Player -->
    <StickyAudioPlayer
      v-if="currentSection === 'LISTENING' && !placement.completedResult"
      :src="sampleWav"
      :title="currentListeningQ?.sectionTitle || 'Placement Audio'"
    />

    <!-- Pastki CTA tugmasi -->
    <footer
      v-if="!placement.completedResult"
      class="border-t border-slate-200 bg-white px-4 pt-3 safe-pb dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mx-auto max-w-lg">
        <BaseButton
          variant="primary"
          size="lg"
          full-width
          :disabled="!canClickCta"
          :loading="placement.loading"
          @click="handleCtaClick"
        >
          {{
            currentSection === 'SPEAKING'
              ? 'Natijani ko‘rish va Roadmap tuzish'
              : 'Keyingisi'
          }}
        </BaseButton>
      </div>
    </footer>
  </div>
</template>
