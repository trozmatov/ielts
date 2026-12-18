<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Home, Map, Dumbbell, BookOpen, User, Sparkles } from 'lucide-vue-next';
import BottomNav from './BottomNav.vue';
import OfflineBanner from '@/components/common/OfflineBanner.vue';

const route = useRoute();
const router = useRouter();

const navItems = [
  { name: 'home', label: 'Bosh sahifa', to: '/', icon: Home },
  { name: 'roadmap', label: 'Roadmap', to: '/roadmap', icon: Map },
  { name: 'practice', label: 'Mashqlar', to: '/practice', icon: Dumbbell },
  { name: 'vocab', label: "Lug'at", to: '/vocab', icon: BookOpen },
  { name: 'profile', label: 'Profil', to: '/profile', icon: User },
] as const;

const currentName = computed(() => route.name);
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <!-- Tablet / Desktop yon panel -->
    <aside
      class="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white md:p-4 dark:md:border-slate-800 dark:md:bg-slate-900"
    >
      <div class="mb-6 flex items-center gap-2.5 px-2 pt-2">
        <div
          class="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm"
        >
          <Sparkles class="h-5 w-5" />
        </div>
        <div>
          <p class="text-base font-bold leading-none text-slate-900 dark:text-white">
            IELTS Ustoz
          </p>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Academic AI tayyorlov
          </p>
        </div>
      </div>

      <nav class="flex flex-1 flex-col gap-1.5">
        <button
          v-for="item in navItems"
          :key="item.name"
          type="button"
          class="flex min-h-[48px] items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold transition-colors cursor-pointer"
          :class="
            currentName === item.name
              ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          "
          @click="router.push(item.to)"
        >
          <component :is="item.icon" class="h-5 w-5" />
          <span>{{ item.label }}</span>
        </button>
      </nav>
    </aside>

    <!-- Asosiy kontent maydoni -->
    <main class="mx-auto min-h-screen max-w-lg pb-24 md:ml-64 md:max-w-3xl md:pb-10">
      <div class="px-4 pt-4 safe-pt">
        <OfflineBanner />
        <RouterView />
      </div>
    </main>

    <!-- Mobil pastki 5 talik navigatsiya -->
    <BottomNav />
  </div>
</template>
