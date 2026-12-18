<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Play, Pause, Volume2, Lock } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    src: string;
    title?: string;
    examMode?: boolean;
  }>(),
  {
    title: 'Listening Audio',
    examMode: false,
  }
);

const emit = defineEmits<{
  ended: [];
}>();

const audioRef = ref<HTMLAudioElement | null>(null);
const isPlaying = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const playbackRate = ref<number>(1);
const playCount = ref(0);

const speeds = [0.75, 1, 1.25] as const;

const isLockedByExamMode = computed(
  () => props.examMode && playCount.value >= 1 && !isPlaying.value
);

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function updateMediaSession() {
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: props.title,
      artist: 'IELTS Ustoz',
      album: 'Listening Mashqi',
    });
    navigator.mediaSession.setActionHandler('play', () => {
      void togglePlay();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audioRef.value?.pause();
    });
  }
}

async function togglePlay() {
  const el = audioRef.value;
  if (!el || isLockedByExamMode.value) return;

  if (el.paused) {
    try {
      await el.play();
      updateMediaSession();
    } catch {
      // autoplay/decode error
    }
  } else {
    el.pause();
  }
}

function cycleSpeed() {
  const idx = speeds.indexOf(playbackRate.value as (typeof speeds)[number]);
  const next = speeds[(idx + 1) % speeds.length] ?? 1;
  playbackRate.value = next;
  if (audioRef.value) {
    audioRef.value.playbackRate = next;
  }
}

function onSeek(event: Event) {
  if (props.examMode || !audioRef.value) return;
  const target = event.target as HTMLInputElement;
  audioRef.value.currentTime = Number(target.value);
}

watch(
  () => props.src,
  () => {
    isPlaying.value = false;
    currentTime.value = 0;
    duration.value = 0;
    playCount.value = 0;
  }
);

onMounted(() => {
  if (audioRef.value) {
    audioRef.value.playbackRate = playbackRate.value;
  }
});

onBeforeUnmount(() => {
  audioRef.value?.pause();
});
</script>

<template>
  <div
    class="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
  >
    <audio
      ref="audioRef"
      :src="src"
      preload="auto"
      @play="isPlaying = true"
      @pause="isPlaying = false"
      @timeupdate="currentTime = audioRef?.currentTime ?? 0"
      @loadedmetadata="duration = audioRef?.duration ?? 0"
      @ended="
        isPlaying = false;
        playCount += 1;
        emit('ended');
      "
    />

    <div class="mx-auto flex max-w-lg items-center gap-3">
      <button
        type="button"
        :disabled="isLockedByExamMode"
        :aria-label="isPlaying ? 'To‘xtatish' : 'Tinglash'"
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm transition active:scale-95 disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 cursor-pointer"
        @click="togglePlay"
      >
        <Lock v-if="isLockedByExamMode" class="h-5 w-5" />
        <Pause v-else-if="isPlaying" class="h-5 w-5" />
        <Play v-else class="h-5 w-5 translate-x-0.5" />
      </button>

      <div class="min-w-0 flex-1">
        <div class="mb-1 flex items-center justify-between gap-2 text-xs">
          <span class="flex items-center gap-1 truncate font-semibold text-slate-700 dark:text-slate-200">
            <Volume2 class="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span class="truncate">{{ title }}</span>
            <span
              v-if="examMode"
              class="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            >
              1x imtihon
            </span>
          </span>
          <span class="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
            {{ formatTime(currentTime) }} / {{ formatTime(duration) }}
          </span>
        </div>

        <input
          type="range"
          min="0"
          :max="duration || 100"
          step="0.1"
          :value="currentTime"
          :disabled="examMode"
          class="h-2 w-full cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
          @input="onSeek"
        />
      </div>

      <button
        type="button"
        class="min-h-[44px] min-w-[52px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
        @click="cycleSpeed"
      >
        {{ playbackRate }}x
      </button>
    </div>
  </div>
</template>
