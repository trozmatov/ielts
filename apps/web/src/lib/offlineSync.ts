import { ref } from 'vue';
import { getPendingAttempts } from './offlineDb';
import { useRoadmapStore } from '@/stores/roadmap';
import { useUiStore } from '@/stores/ui';

export const isOnline = ref(
  typeof navigator !== 'undefined' ? navigator.onLine : true
);
export const pendingOfflineCount = ref(0);

let initialized = false;

export async function refreshPendingCount(): Promise<void> {
  try {
    const items = await getPendingAttempts();
    pendingOfflineCount.value = items.length;
  } catch {
    pendingOfflineCount.value = 0;
  }
}

export async function runOfflineSync(): Promise<void> {
  if (!isOnline.value) return;
  const roadmap = useRoadmapStore();
  const ui = useUiStore();
  const synced = await roadmap.syncPendingAttempts();
  await refreshPendingCount();
  if (synced > 0) {
    ui.showToast(`${synced} ta offline mashq serverga sinxronlandi`, 'success');
  }
}

export function initOfflineSyncListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  void refreshPendingCount();

  window.addEventListener('online', () => {
    isOnline.value = true;
    void runOfflineSync();
  });

  window.addEventListener('offline', () => {
    isOnline.value = false;
    void refreshPendingCount();
  });
}
