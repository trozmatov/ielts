<script setup lang="ts">
import { computed } from 'vue';
import { X, Clock, Zap } from 'lucide-vue-next';
import BaseButton from '@/components/common/BaseButton.vue';

const props = withDefaults(
  defineProps<{
    currentStep: number;
    totalSteps: number;
    title?: string;
    timerText?: string;
    xp?: number;
    ctaLabel?: string;
    ctaDisabled?: boolean;
    ctaLoading?: boolean;
    showCta?: boolean;
  }>(),
  {
    ctaLabel: 'Tekshirish',
    ctaDisabled: false,
    ctaLoading: false,
    showCta: true,
  }
);

const emit = defineEmits<{
  close: [];
  submit: [];
}>();

const progressPercent = computed(() => {
  if (props.totalSteps <= 0) return 0;
  return Math.min(100, Math.round((props.currentStep / props.totalSteps) * 100));
});
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      <!-- Yuqori progress bar va meta -->
      <header
        class="border-b border-slate-200 bg-white px-3 py-2.5 safe-pt dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mx-auto flex max-w-lg items-center gap-2">
          <button
            type="button"
            aria-label="Mashqdan chiqish"
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>

          <div class="min-w-0 flex-1">
            <div class="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span class="min-w-0 truncate">{{ title || 'Mashq' }}</span>
              <span class="shrink-0 whitespace-nowrap tabular-nums">{{ currentStep }} / {{ totalSteps }}</span>
            </div>
            <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                class="h-full rounded-full bg-blue-600 transition-all duration-300"
                :style="{ width: `${progressPercent}%` }"
              />
            </div>
          </div>

          <div
            v-if="timerText"
            class="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2 py-1.5 text-[11px] font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Clock class="h-3.5 w-3.5 text-blue-600" />
            <span>{{ timerText }}</span>
          </div>

          <div
            v-if="typeof xp === 'number'"
            class="flex shrink-0 items-center gap-1 rounded-xl bg-amber-50 px-2 py-1.5 text-[11px] font-bold tabular-nums text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
          >
            <Zap class="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            <span>{{ xp }}</span>
          </div>
        </div>
      </header>

      <!-- Asosiy savol maydoni (bitta ekranda bitta vazifa) -->
      <div class="flex-1 overflow-y-auto px-4 py-5">
        <div class="mx-auto max-w-lg space-y-4">
          <slot />
        </div>
      </div>

      <!-- Ixtiyoriy sticky media yoki qo'shimcha panel -->
      <slot name="sticky-extra" />

      <!-- Pastki yopishib turuvchi Tekshirish tugmasi (bosh barmoq zonasi) -->
      <footer
        v-if="showCta"
        class="border-t border-slate-200 bg-white px-4 pt-3 safe-pb dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="mx-auto max-w-lg">
          <BaseButton
            variant="primary"
            size="lg"
            full-width
            :disabled="ctaDisabled"
            :loading="ctaLoading"
            @click="emit('submit')"
          >
            {{ ctaLabel }}
          </BaseButton>
        </div>
      </footer>
    </div>
  </Teleport>
</template>
