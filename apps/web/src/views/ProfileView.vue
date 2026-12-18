<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Moon, Type, Wifi, LogOut, Target, Clock, Bell, Shield } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { vibrateTap } from '@/lib/haptics';
import { subscribeToPush, unsubscribeFromPush } from '@/lib/push';
import BaseButton from '@/components/common/BaseButton.vue';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const pushEnabled = ref(false);
const reminderTime = ref('20:00');
const canOpenAdmin = computed(
  () => auth.user?.role === 'ADMIN' || auth.isDemoMode
);

onMounted(() => {
  try {
    const raw = localStorage.getItem('ielts_demo_push');
    if (raw) {
      const parsed = JSON.parse(raw) as { enabled?: boolean; reminderTime?: string };
      pushEnabled.value = Boolean(parsed.enabled);
      if (parsed.reminderTime) reminderTime.value = parsed.reminderTime;
    }
  } catch {
    // ignore
  }
});

async function toggleSetting(key: 'darkMode' | 'largeFont' | 'liteMode') {
  vibrateTap();
  const next = {
    darkMode: key === 'darkMode' ? !ui.darkMode : ui.darkMode,
    largeFont: key === 'largeFont' ? !ui.largeFont : ui.largeFont,
    liteMode: key === 'liteMode' ? !ui.liteMode : ui.liteMode,
  };
  await auth.updateSettings(next);
}

async function togglePush() {
  vibrateTap();
  if (pushEnabled.value) {
    await unsubscribeFromPush(auth.isDemoMode);
    pushEnabled.value = false;
    ui.showToast('Push eslatmalar o‘chirildi', 'info');
    return;
  }

  const res = await subscribeToPush(reminderTime.value, auth.isDemoMode);
  if (res.ok) {
    pushEnabled.value = true;
    ui.showToast(res.message, 'success');
  } else {
    ui.showToast(res.message, 'error');
  }
}

async function handleLogout() {
  await auth.logout();
  await router.replace('/auth');
}
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-extrabold">Profil va sozlamalar</h1>

    <!-- Foydalanuvchi kartochkasi -->
    <section
      class="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl font-extrabold text-white"
      >
        {{ (auth.user?.name || auth.user?.email || 'I').charAt(0).toUpperCase() }}
      </div>
      <div class="min-w-0 flex-1">
        <p class="truncate text-base font-extrabold">
          {{ auth.user?.name || 'O‘quvchi' }}
        </p>
        <p class="truncate text-xs text-slate-500 dark:text-slate-400">
          {{ auth.user?.email }}
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <span
            class="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <Target class="h-3.5 w-3.5" />
            Maqsad: {{ auth.user?.targetBand?.toFixed(1) ?? '6.5' }}
          </span>
          <span
            class="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          >
            <Clock class="h-3.5 w-3.5" />
            {{ auth.user?.dailyMinutes ?? 20 }} daq/kun
          </span>
        </div>
      </div>
    </section>

    <!-- Ko'rinish va unumdorlik sozlamalari -->
    <section
      class="divide-y divide-slate-100 rounded-3xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900"
    >
      <button
        type="button"
        role="switch"
        :aria-checked="ui.darkMode"
        class="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
        @click="toggleSetting('darkMode')"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Moon class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-bold">Qorong‘i rejim</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Tungi o‘qish uchun ko‘zni asraydi
            </p>
          </div>
        </div>
        <span
          class="flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors"
          :class="ui.darkMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'"
        >
          <span
            class="h-5 w-5 rounded-full bg-white shadow-xs transition-transform"
            :class="ui.darkMode ? 'translate-x-5' : 'translate-x-0'"
          />
        </span>
      </button>

      <button
        type="button"
        role="switch"
        :aria-checked="ui.largeFont"
        class="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
        @click="toggleSetting('largeFont')"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Type class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-bold">Katta shrift</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Reading matnlari va savollarni kattalashtiradi
            </p>
          </div>
        </div>
        <span
          class="flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors"
          :class="ui.largeFont ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'"
        >
          <span
            class="h-5 w-5 rounded-full bg-white shadow-xs transition-transform"
            :class="ui.largeFont ? 'translate-x-5' : 'translate-x-0'"
          />
        </span>
      </button>

      <button
        type="button"
        role="switch"
        :aria-checked="ui.liteMode"
        class="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
        @click="toggleSetting('liteMode')"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Wifi class="h-5 w-5" />
          </div>
          <div>
            <p class="text-sm font-bold">Yengil rejim (sekin internet)</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Animatsiyalarni kamaytiradi, audioni oldindan yuklaydi
            </p>
          </div>
        </div>
        <span
          class="flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors"
          :class="ui.liteMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'"
        >
          <span
            class="h-5 w-5 rounded-full bg-white shadow-xs transition-transform"
            :class="ui.liteMode ? 'translate-x-5' : 'translate-x-0'"
          />
        </span>
      </button>

      <!-- Web Push eslatmalar -->
      <div class="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Bell class="h-5 w-5" />
          </div>
          <div class="min-w-0">
            <p class="text-sm font-bold">Kunlik eslatma (Push)</p>
            <div class="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span>Vaqt:</span>
              <input
                v-model="reminderTime"
                type="time"
                class="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          :aria-checked="pushEnabled"
          class="flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer"
          :class="pushEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'"
          @click="togglePush"
        >
          <span
            class="h-5 w-5 rounded-full bg-white shadow-xs transition-transform"
            :class="pushEnabled ? 'translate-x-5' : 'translate-x-0'"
          />
        </button>
      </div>
    </section>

    <!-- Desktop Admin Panel havolasi -->
    <BaseButton
      v-if="canOpenAdmin"
      variant="secondary"
      size="lg"
      full-width
      @click="router.push('/admin')"
    >
      <Shield class="h-4 w-4" />
      <span>Admin Panel (Desktop)</span>
    </BaseButton>

    <BaseButton variant="outline" size="lg" full-width @click="handleLogout">
      <LogOut class="h-4 w-4 text-rose-600" />
      <span class="text-rose-600">Tizimdan chiqish</span>
    </BaseButton>
  </div>
</template>
