import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { UserSettings } from '@ielts/shared';

export interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  text: string;
}

const STORAGE_KEY = 'ielts_ui_settings';

function readStoredSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { darkMode: false, largeFont: false, liteMode: false };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      darkMode: Boolean(parsed.darkMode),
      largeFont: Boolean(parsed.largeFont),
      liteMode: Boolean(parsed.liteMode),
    };
  } catch {
    return { darkMode: false, largeFont: false, liteMode: false };
  }
}

export const useUiStore = defineStore('ui', () => {
  const initial = readStoredSettings();
  const darkMode = ref(initial.darkMode);
  const largeFont = ref(initial.largeFont);
  const liteMode = ref(initial.liteMode);
  const toasts = ref<ToastMessage[]>([]);

  let nextToastId = 1;

  function applyDomClasses() {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode.value);
    root.classList.toggle('large-font', largeFont.value);
    root.classList.toggle('lite-mode', liteMode.value);
  }

  function persistLocal() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          darkMode: darkMode.value,
          largeFont: largeFont.value,
          liteMode: liteMode.value,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  function applySettings(settings: UserSettings) {
    darkMode.value = settings.darkMode;
    largeFont.value = settings.largeFont;
    liteMode.value = settings.liteMode;
    applyDomClasses();
    persistLocal();
  }

  function showToast(text: string, type: ToastMessage['type'] = 'info', duration = 3200) {
    const id = nextToastId++;
    toasts.value.push({ id, type, text });
    window.setTimeout(() => {
      dismissToast(id);
    }, duration);
  }

  function dismissToast(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  applyDomClasses();

  return {
    darkMode,
    largeFont,
    liteMode,
    toasts,
    applyDomClasses,
    applySettings,
    showToast,
    dismissToast,
  };
});
