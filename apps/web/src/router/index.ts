import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import AppShell from '@/components/layout/AppShell.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/auth',
      name: 'auth',
      component: () => import('@/views/AuthView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('@/views/OnboardingView.vue'),
      meta: { requiresAuth: true, onboardingRoute: true },
    },
    {
      path: '/placement',
      name: 'placement',
      component: () => import('@/views/PlacementView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/',
      component: AppShell,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/views/HomeView.vue'),
        },
        {
          path: 'roadmap',
          name: 'roadmap',
          component: () => import('@/views/RoadmapView.vue'),
        },
        {
          path: 'practice',
          name: 'practice',
          component: () => import('@/views/PracticeView.vue'),
        },
        {
          path: 'vocab',
          name: 'vocab',
          component: () => import('@/views/VocabView.vue'),
        },
        {
          path: 'profile',
          name: 'profile',
          component: () => import('@/views/ProfileView.vue'),
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) {
    await auth.fetchMe();
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'auth' };
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return auth.needsOnboarding ? { name: 'onboarding' } : { name: 'home' };
  }

  if (auth.isAuthenticated && auth.needsOnboarding && !to.meta.onboardingRoute) {
    return { name: 'onboarding' };
  }

  if (auth.isAuthenticated && !auth.needsOnboarding && to.meta.onboardingRoute) {
    return { name: 'home' };
  }

  return true;
});

export default router;
