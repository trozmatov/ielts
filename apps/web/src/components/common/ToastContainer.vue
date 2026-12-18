<script setup lang="ts">
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-vue-next';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
</script>

<template>
  <div
    class="pointer-events-none fixed top-3 right-3 left-3 z-[60] mx-auto flex max-w-md flex-col gap-2 safe-pt"
  >
    <div
      v-for="toast in ui.toasts"
      :key="toast.id"
      class="pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md"
      :class="{
        'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100':
          toast.type === 'success',
        'border-rose-200 bg-rose-50/95 text-rose-900 dark:border-rose-800 dark:bg-rose-950/95 dark:text-rose-100':
          toast.type === 'error',
        'border-slate-200 bg-white/95 text-slate-900 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100':
          toast.type === 'info',
      }"
    >
      <CheckCircle2 v-if="toast.type === 'success'" class="h-5 w-5 shrink-0 text-emerald-600" />
      <AlertCircle v-else-if="toast.type === 'error'" class="h-5 w-5 shrink-0 text-rose-600" />
      <Info v-else class="h-5 w-5 shrink-0 text-blue-600" />
      <span class="flex-1">{{ toast.text }}</span>
      <button
        type="button"
        class="p-1 opacity-70 hover:opacity-100"
        aria-label="Yopish"
        @click="ui.dismissToast(toast.id)"
      >
        <X class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
