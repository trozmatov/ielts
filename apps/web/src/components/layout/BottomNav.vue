<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Home, Map, Dumbbell, BookOpen, User } from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();

const tabs = [
  { name: 'home', label: 'Bosh sahifa', to: '/', icon: Home },
  { name: 'roadmap', label: 'Roadmap', to: '/roadmap', icon: Map },
  { name: 'practice', label: 'Mashqlar', to: '/practice', icon: Dumbbell },
  { name: 'vocab', label: "Lug'at", to: '/vocab', icon: BookOpen },
  { name: 'profile', label: 'Profil', to: '/profile', icon: User },
] as const;

const currentName = computed(() => route.name);

function navigate(to: string) {
  void router.push(to);
}
</script>

<template>
  <nav
    aria-label="Asosiy navigatsiya"
    class="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
  >
    <div class="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1 safe-pb">
      <button
        v-for="tab in tabs"
        :key="tab.name"
        type="button"
        class="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 transition-colors cursor-pointer"
        :class="
          currentName === tab.name
            ? 'text-blue-600 dark:text-blue-400'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        "
        @click="navigate(tab.to)"
      >
        <component
          :is="tab.icon"
          class="h-5 w-5"
          :stroke-width="currentName === tab.name ? 2.4 : 1.9"
        />
        <span class="text-[10.5px] font-medium leading-tight whitespace-nowrap">
          {{ tab.label }}
        </span>
      </button>
    </div>
  </nav>
</template>
