<script setup lang="ts">
import { onMounted } from 'vue';
import { WifiOff, RefreshCw } from 'lucide-vue-next';
import {
  initOfflineSyncListener,
  isOnline,
  pendingOfflineCount,
  runOfflineSync,
} from '@/lib/offlineSync';

onMounted(() => {
  initOfflineSyncListener();
});
</script>

<template>
  <div
    v-if="!isOnline || pendingOfflineCount > 0"
    class="mb-3 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold"
    :class="
      !isOnline
        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-100'
        : 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-100'
    "
  >
    <div class="flex items-center gap-2 min-w-0">
      <WifiOff v-if="!isOnline" class="h-4 w-4 shrink-0 text-amber-600" />
      <RefreshCw v-else class="h-4 w-4 shrink-0 text-blue-600" />
      <span class="truncate">
        {{
          !isOnline
            ? 'Offline rejim: natijalar keyinroq sinxronlanadi'
            : `${pendingOfflineCount} ta offline urinish sinxronlashni kutmoqda`
        }}
      </span>
    </div>

    <button
      v-if="isOnline && pendingOfflineCount > 0"
      type="button"
      class="shrink-0 rounded-xl bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
      @click="runOfflineSync"
    >
      Sinxronlash
    </button>
  </div>
</template>
