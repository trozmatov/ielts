<script setup lang="ts">
import { Sparkles, Loader2, CheckCircle2 } from 'lucide-vue-next';

defineProps<{
  status: 'QUEUED' | 'GRADING' | 'COMPLETED' | 'FAILED';
  label?: string;
}>();

const emit = defineEmits<{
  openResult: [];
}>();
</script>

<template>
  <div
    class="flex items-center justify-between gap-3 rounded-2xl border p-3.5"
    :class="{
      'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-100':
        status === 'QUEUED' || status === 'GRADING',
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100':
        status === 'COMPLETED',
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-100':
        status === 'FAILED',
    }"
  >
    <div class="flex items-center gap-3 min-w-0">
      <Loader2
        v-if="status === 'QUEUED' || status === 'GRADING'"
        class="h-5 w-5 shrink-0 animate-spin text-blue-600 dark:text-blue-400"
      />
      <CheckCircle2
        v-else-if="status === 'COMPLETED'"
        class="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
      />
      <Sparkles v-else class="h-5 w-5 shrink-0 text-rose-600" />

      <div class="min-w-0">
        <p class="truncate text-sm font-bold">
          <template v-if="status === 'QUEUED' || status === 'GRADING'">
            Baholanmoqda...
          </template>
          <template v-else-if="status === 'COMPLETED'">
            Natija tayyor!
          </template>
          <template v-else>
            Baholashda xatolik
          </template>
        </p>
        <p class="truncate text-xs opacity-80">
          {{
            label ||
            (status === 'COMPLETED'
              ? 'AI fikr-mulohazasi va band ballini ko‘rishingiz mumkin'
              : 'AI javobingizni 4 mezon bo‘yicha tahlil qilmoqda')
          }}
        </p>
      </div>
    </div>

    <button
      v-if="status === 'COMPLETED'"
      type="button"
      class="min-h-[40px] shrink-0 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
      @click="emit('openResult')"
    >
      Ko‘rish
    </button>
  </div>
</template>
