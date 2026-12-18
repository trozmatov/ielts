<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';
import { X } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  title?: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
    emit('close');
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }
  }
);

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
    >
      <div
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px] transition-opacity"
        @click="emit('close')"
      />

      <div
        class="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-3xl"
      >
        <div class="flex flex-col items-center pt-3 pb-2 px-4 border-b border-slate-100 dark:border-slate-800">
          <div class="mb-2 h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
          <div class="flex w-full items-center justify-between gap-2">
            <h3 class="text-base font-bold text-slate-900 dark:text-white">
              {{ title || 'Matn' }}
            </h3>
            <button
              type="button"
              aria-label="Yopish"
              class="touch-target flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              @click="emit('close')"
            >
              <X class="h-5 w-5" />
            </button>
          </div>
        </div>

        <div class="overflow-y-auto px-4 py-4 safe-pb">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
