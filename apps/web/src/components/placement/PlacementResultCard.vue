<script setup lang="ts">
import { AlertCircle, Target, TrendingUp, Map } from 'lucide-vue-next';
import type { PlacementCompleteResponse } from '@ielts/shared';
import BaseButton from '@/components/common/BaseButton.vue';

defineProps<{
  result: PlacementCompleteResponse;
  targetBand: number;
}>();

const emit = defineEmits<{
  goRoadmap: [];
}>();
</script>

<template>
  <div class="space-y-4">
    <!-- Umumiy ball -->
    <section
      class="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-lg"
    >
      <div class="flex items-center justify-between">
        <span class="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
          Placement natijasi (taxminiy)
        </span>
        <span class="inline-flex items-center gap-1 text-xs font-semibold text-blue-100">
          <Target class="h-3.5 w-3.5" />
          Maqsad: {{ targetBand.toFixed(1) }}
        </span>
      </div>

      <div class="mt-4 flex items-baseline gap-3">
        <p class="text-5xl font-black tracking-tight">
          {{ result.bands.overall.toFixed(1) }}
        </p>
        <div class="text-xs text-blue-100">
          <p class="font-bold text-white">Taxminiy umumiy band</p>
          <p v-if="result.targetGap > 0" class="mt-0.5">
            Maqsadgacha +{{ result.targetGap.toFixed(1) }} ball masofa
          </p>
          <p v-else class="mt-0.5 text-emerald-200 font-semibold">
            Maqsad darajasidasiz!
          </p>
        </div>
      </div>
    </section>

    <!-- Aniq "taxminiy" eslatmasi -->
    <div
      class="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-100"
    >
      <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p class="leading-relaxed">
        <strong>Eslatma:</strong> Ushbu natija dastlabki <strong>taxminiy</strong> baholash bo‘lib, shaxsiy o‘quv rejangizni tuzish uchun xizmat qiladi.
      </p>
    </div>

    <!-- 4 ko'nikma bo'yicha bandlar -->
    <section
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <h2 class="mb-3 text-sm font-bold">Ko‘nikmalar kesimida (taxminiy)</h2>
      <div class="grid grid-cols-2 gap-2.5">
        <div
          v-for="item in [
            { label: 'Listening', val: result.bands.listening },
            { label: 'Reading', val: result.bands.reading },
            { label: 'Writing', val: result.bands.writing },
            { label: 'Speaking', val: result.bands.speaking },
          ]"
          :key="item.label"
          class="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70"
        >
          <div class="flex items-center justify-between text-xs font-semibold">
            <span class="text-slate-500 dark:text-slate-400">{{ item.label }}</span>
            <span class="text-base font-extrabold text-blue-600 dark:text-blue-400">
              {{ item.val.toFixed(1) }}
            </span>
          </div>
          <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              class="h-full rounded-full bg-blue-600"
              :style="{ width: `${(item.val / 9) * 100}%` }"
            />
          </div>
        </div>
      </div>
      <p class="mt-2.5 text-[11px] text-slate-400">
        Grammatika va lug‘at darajasi: Band {{ result.bands.grammarVocab.toFixed(1) }}
      </p>
    </section>

    <!-- 3 ta asosiy zaif nuqta -->
    <section
      class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mb-3 flex items-center gap-2">
        <TrendingUp class="h-4 w-4 text-amber-500" />
        <h2 class="text-sm font-bold">3 ta asosiy zaif nuqta</h2>
      </div>
      <ul class="space-y-2">
        <li
          v-for="(wp, idx) in result.weakPoints"
          :key="idx"
          class="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 text-xs leading-relaxed dark:bg-slate-800/70"
        >
          <span
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-extrabold text-slate-950"
          >
            {{ idx + 1 }}
          </span>
          <span>{{ wp }}</span>
        </li>
      </ul>
    </section>

    <BaseButton variant="primary" size="lg" full-width @click="emit('goRoadmap')">
      <Map class="h-5 w-5" />
      <span>Shaxsiy Roadmapni ko‘rish</span>
    </BaseButton>
  </div>
</template>
