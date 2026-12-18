<script setup lang="ts">
import type { Component } from 'vue';
import BaseButton from './BaseButton.vue';

defineProps<{
  icon?: Component;
  title: string;
  description: string;
  actionLabel?: string;
}>();

const emit = defineEmits<{
  action: [];
}>();
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900"
  >
    <div
      v-if="icon"
      class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
    >
      <component :is="icon" class="h-7 w-7" />
    </div>
    <h3 class="text-base font-bold text-slate-900 dark:text-white">{{ title }}</h3>
    <p class="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">
      {{ description }}
    </p>
    <BaseButton
      v-if="actionLabel"
      class="mt-5"
      variant="primary"
      @click="emit('action')"
    >
      {{ actionLabel }}
    </BaseButton>
  </div>
</template>
