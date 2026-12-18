<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Sparkles, Mail, Lock, User as UserIcon } from 'lucide-vue-next';
import { loginSchema, registerSchema } from '@ielts/shared';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { ApiError } from '@/lib/api';
import BaseButton from '@/components/common/BaseButton.vue';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const mode = ref<'login' | 'register'>('login');
const name = ref('');
const email = ref('');
const password = ref('');
const errorMsg = ref('');
const googleContainer = ref<HTMLDivElement | null>(null);

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

async function handleSubmit() {
  errorMsg.value = '';
  try {
    if (mode.value === 'register') {
      const parsed = registerSchema.safeParse({
        email: email.value,
        password: password.value,
        name: name.value.trim() || undefined,
      });
      if (!parsed.success) {
        errorMsg.value = parsed.error.issues[0]?.message ?? 'Maʼlumotlarni tekshiring';
        return;
      }
      await auth.register(parsed.data);
      ui.showToast('Hisobingiz yaratildi!', 'success');
    } else {
      const parsed = loginSchema.safeParse({
        email: email.value,
        password: password.value,
      });
      if (!parsed.success) {
        errorMsg.value = parsed.error.issues[0]?.message ?? 'Email va parolni kiriting';
        return;
      }
      await auth.login(parsed.data);
      ui.showToast('Xush kelibsiz!', 'success');
    }

    await router.replace(auth.needsOnboarding ? '/onboarding' : '/');
  } catch (err) {
    if (err instanceof ApiError) {
      errorMsg.value = err.message;
    } else {
      errorMsg.value = 'Server bilan bog‘lanib bo‘lmadi';
    }
  }
}

onMounted(() => {
  if (!googleClientId || typeof window === 'undefined') return;
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  script.defer = true;
  script.onload = () => {
    const g = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: Record<string, unknown>) => void;
            renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
          };
        };
      };
    }).google;
    if (g?.accounts?.id && googleContainer.value) {
      g.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response: { credential?: string }) => {
          if (!response.credential) return;
          try {
            await auth.loginWithGoogle(response.credential);
            await router.replace(auth.needsOnboarding ? '/onboarding' : '/');
          } catch (err) {
            errorMsg.value =
              err instanceof ApiError ? err.message : 'Google orqali kirishda xatolik';
          }
        },
      });
      g.accounts.id.renderButton(googleContainer.value, {
        theme: 'outline',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    }
  };
  document.head.appendChild(script);
});
</script>

<template>
  <div
    class="flex min-h-screen flex-col justify-between bg-slate-50 px-4 py-6 dark:bg-slate-950 safe-pt safe-pb"
  >
    <div class="mx-auto w-full max-w-md pt-4">
      <div class="mb-6 flex items-center gap-3">
        <div
          class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/25"
        >
          <Sparkles class="h-6 w-6" />
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white">
            IELTS Ustoz
          </h1>
          <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
            Kuniga 10–30 daqiqada maqsad ballga chiqing
          </p>
        </div>
      </div>

      <!-- Tab almashtirgich -->
      <div
        class="mb-5 grid grid-cols-2 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-900"
      >
        <button
          type="button"
          class="min-h-[44px] rounded-xl text-sm font-bold transition cursor-pointer"
          :class="
            mode === 'login'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          "
          @click="
            mode = 'login';
            errorMsg = '';
          "
        >
          Kirish
        </button>
        <button
          type="button"
          class="min-h-[44px] rounded-xl text-sm font-bold transition cursor-pointer"
          :class="
            mode === 'register'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-600 dark:text-slate-400'
          "
          @click="
            mode = 'register';
            errorMsg = '';
          "
        >
          Ro‘yxatdan o‘tish
        </button>
      </div>

      <form
        class="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        @submit.prevent="handleSubmit"
      >
        <div v-if="mode === 'register'">
          <label class="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Ismingiz (ixtiyoriy)
          </label>
          <div class="relative">
            <UserIcon class="pointer-events-none absolute top-3.5 left-3.5 h-5 w-5 text-slate-400" />
            <input
              v-model="name"
              type="text"
              autocomplete="name"
              placeholder="Masalan: Azizbek"
              class="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 pr-4 pl-11 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Email manzil
          </label>
          <div class="relative">
            <Mail class="pointer-events-none absolute top-3.5 left-3.5 h-5 w-5 text-slate-400" />
            <input
              v-model="email"
              type="email"
              required
              autocomplete="email"
              placeholder="azizbek@example.com"
              class="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 pr-4 pl-11 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Parol
          </label>
          <div class="relative">
            <Lock class="pointer-events-none absolute top-3.5 left-3.5 h-5 w-5 text-slate-400" />
            <input
              v-model="password"
              type="password"
              required
              :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
              placeholder="Kamida 8 ta belgi"
              class="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-slate-50 pr-4 pl-11 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <p
          v-if="errorMsg"
          class="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {{ errorMsg }}
        </p>

        <BaseButton
          type="submit"
          variant="primary"
          size="lg"
          full-width
          :loading="auth.loading"
        >
          {{ mode === 'login' ? 'Tizimga kirish' : 'Hisob yaratish' }}
        </BaseButton>

        <div class="relative py-2">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div class="relative flex justify-center text-xs">
            <span class="bg-white px-3 text-slate-400 dark:bg-slate-900">yoki</span>
          </div>
        </div>

        <div v-if="googleClientId" ref="googleContainer" class="flex justify-center" />
        <button
          v-else
          type="button"
          class="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
          @click="
            ui.showToast(
              'Google OAuth uchun VITE_GOOGLE_CLIENT_ID sozlanishi kerak',
              'info'
            )
          "
        >
          <span class="font-extrabold text-blue-600">G</span>
          <span>Google bilan davom etish</span>
        </button>
      </form>
    </div>

    <p class="mx-auto mt-6 max-w-md text-center text-xs text-slate-400">
      IELTS Academic tayyorlov platformasi · Shaxsiy AI ustoz
    </p>
  </div>
</template>
