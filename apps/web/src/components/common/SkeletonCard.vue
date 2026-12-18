<script setup lang="ts">
withDefaults(
  defineProps<{
    lines?: number;
  }>(),
  {
    lines: 3,
  }
);
</script>

<template>
  <div
    class="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
  >
    <div class="mb-3 h-4 w-2/5 rounded-lg bg-slate-200 dark:bg-slate-800" />
    <div class="space-y-2.5">
      <div
        v-for="idx in lines"
        :key="idx"
        class="h-3.5 rounded-lg bg-slate-200 dark:bg-slate-800"
        :class="idx === lines ? 'w-3/4' : 'w-full'"
      />
    </div>
  </div>
</template>
