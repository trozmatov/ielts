import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type {
  LoginInput,
  OnboardingInput,
  PublicUser,
  RegisterInput,
  UserSettings,
} from '@ielts/shared';
import { apiFetch } from '@/lib/api';
import { useUiStore } from './ui';

const DEMO_STORAGE_KEY = 'ielts_dev_demo_user';
const isDemoAuthEnabled = import.meta.env.VITE_DEV_DEMO_AUTH === 'true';

function loadDemoUser(): PublicUser | null {
  if (!isDemoAuthEnabled) return null;
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PublicUser) : null;
  } catch {
    return null;
  }
}

function saveDemoUser(user: PublicUser | null) {
  if (!isDemoAuthEnabled) return;
  try {
    if (user) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<PublicUser | null>(null);
  const initialized = ref(false);
  const loading = ref(false);

  const isAuthenticated = computed(() => Boolean(user.value));
  const needsOnboarding = computed(
    () => Boolean(user.value && !user.value.onboardingCompleted)
  );
  const isDemoMode = computed(() => isDemoAuthEnabled);

  function syncSettingsFromUser(u: PublicUser) {
    const ui = useUiStore();
    ui.applySettings(u.settings);
  }

  async function fetchMe(): Promise<void> {
    if (isDemoAuthEnabled) {
      const stored = loadDemoUser();
      if (stored) {
        user.value = stored;
        syncSettingsFromUser(stored);
      }
      initialized.value = true;
      return;
    }

    try {
      const data = await apiFetch<{ user: PublicUser }>('/api/auth/me');
      user.value = data.user;
      syncSettingsFromUser(data.user);
    } catch {
      user.value = null;
    } finally {
      initialized.value = true;
    }
  }

  async function register(input: RegisterInput): Promise<void> {
    loading.value = true;
    try {
      if (isDemoAuthEnabled) {
        const ui = useUiStore();
        const demoUser: PublicUser = {
          id: 'demo-user-1',
          email: input.email,
          role: 'STUDENT',
          name: input.name ?? null,
          targetBand: 6.5,
          examDate: null,
          dailyMinutes: 20,
          interests: [],
          onboardingCompleted: false,
          estimatedBands: null,
          xp: 0,
          level: 1,
          settings: {
            darkMode: ui.darkMode,
            largeFont: ui.largeFont,
            liteMode: ui.liteMode,
          },
          createdAt: new Date().toISOString(),
        };
        user.value = demoUser;
        saveDemoUser(demoUser);
        return;
      }

      const data = await apiFetch<{ user: PublicUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
        skipRefresh: true,
      });
      user.value = data.user;
      syncSettingsFromUser(data.user);
    } finally {
      loading.value = false;
    }
  }

  async function login(input: LoginInput): Promise<void> {
    loading.value = true;
    try {
      if (isDemoAuthEnabled) {
        const existing = loadDemoUser();
        const demoUser: PublicUser = existing && existing.email === input.email
          ? existing
          : {
              id: 'demo-user-1',
              email: input.email,
              role: 'STUDENT',
              name: input.email.split('@')[0] || 'O‘quvchi',
              targetBand: 7.0,
              examDate: new Date(Date.now() + 45 * 86_400_000).toISOString(),
              dailyMinutes: 20,
              interests: ['technology', 'education'],
              onboardingCompleted: true,
              estimatedBands: null,
              xp: 50,
              level: 1,
              settings: { darkMode: false, largeFont: false, liteMode: false },
              createdAt: new Date().toISOString(),
            };
        user.value = demoUser;
        saveDemoUser(demoUser);
        syncSettingsFromUser(demoUser);
        return;
      }

      const data = await apiFetch<{ user: PublicUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
        skipRefresh: true,
      });
      user.value = data.user;
      syncSettingsFromUser(data.user);
    } finally {
      loading.value = false;
    }
  }

  async function loginWithGoogle(idToken: string): Promise<void> {
    loading.value = true;
    try {
      const data = await apiFetch<{ user: PublicUser }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
        skipRefresh: true,
      });
      user.value = data.user;
      syncSettingsFromUser(data.user);
    } finally {
      loading.value = false;
    }
  }

  async function saveOnboarding(input: OnboardingInput): Promise<void> {
    loading.value = true;
    try {
      if (isDemoAuthEnabled && user.value) {
        const updated: PublicUser = {
          ...user.value,
          name: input.name,
          targetBand: input.targetBand,
          examDate: input.examDate ? new Date(input.examDate).toISOString() : null,
          dailyMinutes: input.dailyMinutes,
          interests: input.interests,
          onboardingCompleted: true,
        };
        user.value = updated;
        saveDemoUser(updated);
        return;
      }

      const data = await apiFetch<{ user: PublicUser }>('/api/users/me/onboarding', {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
      user.value = data.user;
    } finally {
      loading.value = false;
    }
  }

  async function updateSettings(settings: UserSettings): Promise<void> {
    const ui = useUiStore();
    ui.applySettings(settings);

    if (user.value) {
      user.value = { ...user.value, settings };
      if (isDemoAuthEnabled) {
        saveDemoUser(user.value);
        return;
      }
      try {
        const data = await apiFetch<{ user: PublicUser }>('/api/users/me/settings', {
          method: 'PATCH',
          body: JSON.stringify(settings),
        });
        user.value = data.user;
      } catch {
        // Sozlamalar lokalda qo'llangan, tarmoq xatosida foydalanuvchini bloklamaymiz
      }
    }
  }

  async function logout(): Promise<void> {
    if (!isDemoAuthEnabled) {
      await apiFetch('/api/auth/logout', { method: 'POST', skipRefresh: true }).catch(
        () => undefined
      );
    }
    saveDemoUser(null);
    user.value = null;
  }

  return {
    user,
    initialized,
    loading,
    isAuthenticated,
    needsOnboarding,
    isDemoMode,
    fetchMe,
    register,
    login,
    loginWithGoogle,
    saveOnboarding,
    updateSettings,
    logout,
  };
});
