<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  Check,
  Lock,
  Play,
  Trophy,
  BookOpen,
  Sparkles,
  RefreshCw,
} from 'lucide-vue-next';
import {
  SKILL_SHORT_UZ,
  roadmapPhaseLabelsUz,
  type CoreSkill,
} from '@ielts/shared';
import { useRoadmapStore, type RoadmapNode } from '@/stores/roadmap';
import { useUiStore } from '@/stores/ui';
import BaseButton from '@/components/common/BaseButton.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import SkeletonCard from '@/components/common/SkeletonCard.vue';
import BottomSheet from '@/components/common/BottomSheet.vue';

const router = useRouter();
const roadmapStore = useRoadmapStore();
const ui = useUiStore();

const selectedWeek = ref<number>(1);
const miniTestNode = ref<RoadmapNode | null>(null);
const miniTestScores = ref<Record<CoreSkill, number>>({
  LISTENING: 6.0,
  READING: 6.5,
  WRITING: 5.5,
  SPEAKING: 6.0,
});

const weeksList = computed(() => {
  const total = roadmapStore.roadmap?.totalWeeks ?? 0;
  return Array.from({ length: total }, (_, i) => i + 1);
});

const weekItems = computed(() =>
  (roadmapStore.roadmap?.items ?? []).filter(
    (item) => item.weekNumber === selectedWeek.value
  )
);

const weekPhaseLabel = computed(() => {
  const first = weekItems.value[0];
  if (!first) return '';
  return roadmapPhaseLabelsUz[first.phase];
});

const weightBadges = computed(() => {
  const w = roadmapStore.roadmap?.skillWeights;
  if (!w) return [];
  return (Object.entries(w) as Array<[CoreSkill, number]>)
    .sort((a, b) => b[1] - a[1])
    .map(([skill, val]) => ({
      skill: SKILL_SHORT_UZ[skill],
      pct: Math.round(val * 100),
    }));
});

onMounted(async () => {
  await roadmapStore.fetchRoadmap();
  const current = roadmapStore.roadmap?.items.find((i) => i.status === 'CURRENT');
  if (current) {
    selectedWeek.value = current.weekNumber;
  }
});

function openNode(node: RoadmapNode) {
  if (node.status === 'LOCKED') {
    ui.showToast('Avval joriy darsni yakunlang', 'info');
    return;
  }

  if (node.isMiniTest) {
    miniTestNode.value = node;
    return;
  }

  if (node.isVocabReview) {
    void router.push('/vocab');
    return;
  }

  const skill =
    node.skill === 'READING' || node.skill === 'LISTENING'
      ? node.skill
      : 'READING';
  void router.push(
    `/practice?skill=${skill}&type=${node.exerciseType}&roadmapItemId=${node.id}`
  );
}

async function submitMiniTest() {
  if (!miniTestNode.value) return;
  await roadmapStore.completeMiniTest(miniTestNode.value.id, miniTestScores.value);
  miniTestNode.value = null;
  ui.showToast('Mini-test yakunlandi! Roadmap natijaga moslashtirildi.', 'success');
}

function getZigzagOffset(idx: number): string {
  const offsets = ['translate-x-0', 'translate-x-3', 'translate-x-0', '-translate-x-3'];
  return offsets[idx % offsets.length] ?? 'translate-x-0';
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h1 class="text-xl font-extrabold">Shaxsiy Roadmap</h1>
        <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Maqsad va zaif ko‘nikmalarga moslashgan haftalik yo‘l
        </p>
      </div>
      <span
        v-if="roadmapStore.roadmap?.lastAdaptedAt"
        class="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
      >
        <RefreshCw class="h-3 w-3" />
        Moslashgan
      </span>
    </div>

    <SkeletonCard v-if="roadmapStore.loading" :lines="4" />

    <!-- Placement test hali o'tilmagan -->
    <EmptyState
      v-else-if="!roadmapStore.roadmap"
      :icon="Sparkles"
      title="Shaxsiy rejangiz hali tuzilmagan"
      description="Avval 25 daqiqalik Placement testni topshiring — tizim zaif ko‘nikmalaringizga qarab 4 bosqichli roadmap tuzib beradi."
      action-label="Placement testni boshlash"
      @action="router.push('/placement')"
    />

    <template v-else>
      <!-- Ko'nikmalar ulushi (40/25/20/15) -->
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="b in weightBadges"
          :key="b.skill"
          class="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          {{ b.skill }}: {{ b.pct }}%
        </span>
      </div>

      <!-- Hafta tanlash -->
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button
          v-for="w in weeksList"
          :key="w"
          type="button"
          class="min-h-[42px] shrink-0 rounded-2xl px-3.5 text-xs font-bold transition cursor-pointer"
          :class="
            selectedWeek === w
              ? 'bg-blue-600 text-white'
              : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          "
          @click="selectedWeek = w"
        >
          {{ w }}-hafta
        </button>
      </div>

      <!-- Bosqich sarlavhasi -->
      <div
        class="rounded-2xl bg-blue-600 px-4 py-3 text-white shadow-sm"
      >
        <p class="text-[11px] font-semibold text-blue-100">{{ selectedWeek }}-hafta</p>
        <p class="text-sm font-extrabold">{{ weekPhaseLabel }}</p>
      </div>

      <!-- Duolingo uslubidagi vertikal egri yo'l -->
      <div class="relative flex flex-col items-center gap-4 overflow-hidden py-3">
        <div
          v-for="(node, idx) in weekItems"
          :key="node.id"
          class="flex w-full max-w-[296px] items-center gap-3 transition-transform"
          :class="getZigzagOffset(idx)"
        >
          <button
            type="button"
            class="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-4 border-slate-50 shadow-md transition active:scale-95 dark:border-slate-950 cursor-pointer"
            :class="{
              'bg-emerald-500 text-white': node.status === 'COMPLETED',
              'bg-blue-600 text-white ring-4 ring-blue-600/25': node.status === 'CURRENT',
              'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400':
                node.status === 'LOCKED',
            }"
            @click="openNode(node)"
          >
            <Check v-if="node.status === 'COMPLETED'" class="h-6 w-6" />
            <Trophy v-else-if="node.isMiniTest" class="h-6 w-6" />
            <BookOpen v-else-if="node.isVocabReview" class="h-5 w-5" />
            <Play v-else-if="node.status === 'CURRENT'" class="h-6 w-6 fill-current" />
            <Lock v-else class="h-5 w-5" />
          </button>

          <button
            type="button"
            class="min-w-0 flex-1 rounded-2xl border p-3 text-left cursor-pointer"
            :class="
              node.status === 'CURRENT'
                ? 'border-blue-300 bg-white shadow-sm dark:border-blue-800 dark:bg-slate-900'
                : 'border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60'
            "
            @click="openNode(node)"
          >
            <p class="truncate text-xs font-extrabold">
              <template v-if="node.isMiniTest">10 daqiqalik Mini-Test</template>
              <template v-else-if="node.isVocabReview">Kunlik lug‘at takrorlash</template>
              <template v-else>
                {{ SKILL_SHORT_UZ[node.skill] }} · {{ node.exerciseType.replace('_', ' ') }}
              </template>
            </p>
            <p class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {{ node.dayNumber }}-kun ·
              {{
                node.status === 'COMPLETED'
                  ? 'Bajarilgan'
                  : node.status === 'CURRENT'
                    ? 'Joriy vazifa'
                    : 'Qulflangan'
              }}
            </p>
          </button>
        </div>
      </div>
    </template>

    <!-- 2 haftalik Mini-Test oynasi -->
    <BottomSheet
      :open="Boolean(miniTestNode)"
      title="2 haftalik nazorat Mini-Testi (10 daq)"
      @close="miniTestNode = null"
    >
      <div class="space-y-4">
        <p class="text-xs text-slate-600 dark:text-slate-300">
          Natijaga qarab qolgan haftalar og‘irligi va mashqlar taqsimoti avtomatik qayta moslanadi.
        </p>

        <div class="space-y-2.5">
          <div
            v-for="sk in (['LISTENING', 'READING', 'WRITING', 'SPEAKING'] as CoreSkill[])"
            :key="sk"
            class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-800"
          >
            <span class="text-xs font-bold">{{ SKILL_SHORT_UZ[sk] }}</span>
            <select
              v-model.number="miniTestScores[sk]"
              class="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
            >
              <option v-for="b in [4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0]" :key="b" :value="b">
                Band {{ b.toFixed(1) }}
              </option>
            </select>
          </div>
        </div>

        <BaseButton variant="primary" size="lg" full-width @click="submitMiniTest">
          Mini-testni yakunlash va Roadmapni moslash
        </BaseButton>
      </div>
    </BottomSheet>
  </div>
</template>
