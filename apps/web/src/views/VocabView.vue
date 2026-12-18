<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { BookOpen, CheckCircle2, RefreshCw } from 'lucide-vue-next';
import { INTEREST_TOPICS } from '@ielts/shared';
import { useVocabStore } from '@/stores/vocab';
import { useUiStore } from '@/stores/ui';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonCard from '@/components/common/SkeletonCard.vue';
import VocabFlashcard from '@/components/vocab/VocabFlashcard.vue';

const vocab = useVocabStore();
const ui = useUiStore();

const reviewedInSession = ref(0);
const currentCard = computed(() => vocab.cards[0] ?? null);

onMounted(async () => {
  await vocab.fetchDue('ALL');
});

async function selectTopic(topic: string) {
  reviewedInSession.value = 0;
  await vocab.fetchDue(topic);
}

async function handleRate(quality: number) {
  if (!currentCard.value) return;
  const intervalDays = await vocab.reviewCard(currentCard.value.id, quality);
  reviewedInSession.value += 1;
  ui.showToast(`Saqlandi! Keyingi takrorlash: ${intervalDays} kundan so‘ng (+5 XP)`, 'success', 2200);
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h1 class="text-xl font-extrabold">Lug‘at (SM-2)</h1>
        <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          O‘rganilgan so‘zlar: {{ vocab.learnedCount }} ta · Bugun: {{ reviewedInSession }} ta
        </p>
      </div>
      <button
        type="button"
        class="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
        @click="vocab.fetchDue(vocab.selectedTopic)"
      >
        <RefreshCw class="h-3.5 w-3.5" />
        <span>Yangilash</span>
      </button>
    </div>

    <!-- Mavzu filtrlari -->
    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        class="min-h-[40px] shrink-0 rounded-2xl px-3.5 text-xs font-bold transition cursor-pointer"
        :class="
          vocab.selectedTopic === 'ALL'
            ? 'bg-blue-600 text-white'
            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        "
        @click="selectTopic('ALL')"
      >
        Barchasi
      </button>
      <button
        v-for="topic in INTEREST_TOPICS.slice(0, 5)"
        :key="topic.id"
        type="button"
        class="min-h-[40px] shrink-0 rounded-2xl px-3.5 text-xs font-bold transition cursor-pointer"
        :class="
          vocab.selectedTopic === topic.labelEn
            ? 'bg-blue-600 text-white'
            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
        "
        @click="selectTopic(topic.labelEn)"
      >
        {{ topic.labelEn }}
      </button>
    </div>

    <SkeletonCard v-if="vocab.loading" :lines="4" />

    <!-- Faol kartochka -->
    <template v-else-if="currentCard">
      <div class="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>Navbatdagi kartochkalar: {{ vocab.cards.length }} ta</span>
        <span>SM-2 intervalli takrorlash</span>
      </div>

      <VocabFlashcard :card="currentCard" @rate="handleRate" />
    </template>

    <!-- Bugungi barcha so'zlar takrorlandi -->
    <EmptyState
      v-else
      :icon="reviewedInSession > 0 ? CheckCircle2 : BookOpen"
      :title="
        reviewedInSession > 0
          ? 'Bugungi takrorlash yakunlandi!'
          : 'Ushbu mavzuda navbatdagi so‘zlar yo‘q'
      "
      description="Barcha kartochkalar SM-2 jadvali bo‘yicha keyingi kunga rejalashtirildi. Boshqa mavzuni tanlang yoki yangi Reading mashqlarini bajaring."
      action-label="Barcha mavzularni ko‘rish"
      @action="selectTopic('ALL')"
    />
  </div>
</template>
