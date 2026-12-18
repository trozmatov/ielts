<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, Calendar, Check, Clock, Target, User } from 'lucide-vue-next';
import {
  DAILY_MINUTES_OPTIONS,
  INTEREST_TOPICS,
  TARGET_BANDS,
  onboardingSchema,
} from '@ielts/shared';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { vibrateTap } from '@/lib/haptics';
import BaseButton from '@/components/common/BaseButton.vue';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const step = ref<1 | 2 | 3>(1);
const name = ref(auth.user?.name ?? '');
const targetBand = ref<number>(auth.user?.targetBand ?? 7.0);
const examDate = ref('');
const dailyMinutes = ref<number>(auth.user?.dailyMinutes ?? 20);
const interests = ref<string[]>(auth.user?.interests ?? []);
const errorMsg = ref('');

const canProceed = computed(() => {
  if (step.value === 1) return name.value.trim().length >= 2;
  if (step.value === 2) return targetBand.value >= 5.5 && targetBand.value <= 8.0;
  return true;
});

function toggleInterest(id: string) {
  vibrateTap();
  if (interests.value.includes(id)) {
    interests.value = interests.value.filter((item) => item !== id);
  } else {
    interests.value = [...interests.value, id];
  }
}

async function handleNext() {
  errorMsg.value = '';
  if (step.value < 3) {
    vibrateTap();
    step.value = (step.value + 1) as 1 | 2 | 3;
    return;
  }

  const parsed = onboardingSchema.safeParse({
    name: name.value.trim(),
    targetBand: targetBand.value,
    examDate: examDate.value || null,
    dailyMinutes: dailyMinutes.value,
    interests: interests.value,
  });

  if (!parsed.success) {
    errorMsg.value = parsed.error.issues[0]?.message ?? 'Maʼlumotlarni tekshiring';
    return;
  }

  try {
    await auth.saveOnboarding(parsed.data);
    ui.showToast('Shaxsiy rejangiz tayyorlanmoqda!', 'success');
    await router.replace('/');
  } catch {
    errorMsg.value = 'Maʼlumotlarni saqlashda xatolik yuz berdi';
  }
}
</script>

<template>
  <div
    class="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
  >
    <!-- Yuqori progress bar (3 ekran) -->
    <header class="px-4 pt-4 safe-pt">
      <div class="mx-auto flex max-w-lg items-center gap-3">
        <button
          v-if="step > 1"
          type="button"
          aria-label="Orqaga"
          class="touch-target flex items-center justify-center rounded-2xl bg-white text-slate-700 shadow-xs dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          @click="step = (step - 1) as 1 | 2 | 3"
        >
          <ArrowLeft class="h-5 w-5" />
        </button>
        <div v-else class="h-12 w-12" />

        <div class="flex flex-1 gap-2">
          <div
            v-for="idx in 3"
            :key="idx"
            class="h-2.5 flex-1 rounded-full transition-colors"
            :class="
              idx <= step ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
            "
          />
        </div>

        <span class="w-10 text-right text-xs font-bold text-slate-500">
          {{ step }}/3
        </span>
      </div>
    </header>

    <!-- Kontent -->
    <main class="flex-1 overflow-y-auto px-4 py-6">
      <div class="mx-auto max-w-lg">
        <!-- 1-EKRAN: Ism -->
        <section v-if="step === 1" class="space-y-5">
          <div
            class="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
          >
            <User class="h-6 w-6" />
          </div>
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight">
              Tanishib olaylik! Ismingiz nima?
            </h1>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Platforma sizga shaxsiy murojaat qilishi va o‘quv rejangizni moslashi uchun kerak.
            </p>
          </div>

          <input
            v-model="name"
            type="text"
            autofocus
            placeholder="Ismingizni yozing (masalan: Madina)"
            class="min-h-[54px] w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-base font-semibold text-slate-900 outline-none focus:border-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </section>

        <!-- 2-EKRAN: Maqsad ball va imtihon sanasi -->
        <section v-else-if="step === 2" class="space-y-6">
          <div
            class="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400"
          >
            <Target class="h-6 w-6" />
          </div>
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight">
              Maqsad IELTS ballingiz qancha?
            </h1>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Haftalik mashqlar murakkabligi va dastur jadvali shu maqsadga qarab tuziladi.
            </p>
          </div>

          <div class="grid grid-cols-3 gap-2.5">
            <button
              v-for="band in TARGET_BANDS"
              :key="band"
              type="button"
              class="min-h-[58px] rounded-2xl border-2 text-lg font-extrabold transition cursor-pointer"
              :class="
                targetBand === band
                  ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
              "
              @click="
                vibrateTap();
                targetBand = band;
              "
            >
              {{ band.toFixed(1) }}
            </button>
          </div>

          <div class="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <label class="flex items-center gap-2 text-sm font-bold">
              <Calendar class="h-4 w-4 text-blue-600" />
              <span>Imtihon sanasi (ixtiyoriy)</span>
            </label>
            <input
              v-model="examDate"
              type="date"
              class="min-h-[48px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <p class="text-xs text-slate-400">
              Aniq sana bo‘lmasa, bo‘sh qoldirishingiz mumkin.
            </p>
          </div>
        </section>

        <!-- 3-EKRAN: Kunlik vaqt va qiziqish mavzulari -->
        <section v-else class="space-y-6">
          <div
            class="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
          >
            <Clock class="h-6 w-6" />
          </div>
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight">
              Kuniga necha daqiqa ajrata olasiz?
            </h1>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Har bir mashq 3–7 daqiqa davom etadi. Muntazamlik eng muhimi.
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <button
              v-for="mins in DAILY_MINUTES_OPTIONS"
              :key="mins"
              type="button"
              class="flex min-h-[60px] flex-col items-center justify-center rounded-2xl border-2 px-3 transition cursor-pointer"
              :class="
                dailyMinutes === mins
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
              "
              @click="
                vibrateTap();
                dailyMinutes = mins;
              "
            >
              <span class="text-lg font-extrabold">{{ mins }} daqiqa</span>
              <span class="text-[11px] opacity-75">
                {{ mins <= 10 ? 'Yengil' : mins === 20 ? 'Optimal' : mins === 30 ? 'Faol' : 'Intensiv' }}
              </span>
            </button>
          </div>

          <div class="space-y-2.5">
            <p class="text-sm font-bold">
              Qiziqish mavzulari (ixtiyoriy)
            </p>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Reading va Speaking mashqlarida sizga yoqadigan mavzular ko‘proq beriladi.
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="topic in INTEREST_TOPICS"
                :key="topic.id"
                type="button"
                class="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-semibold transition cursor-pointer"
                :class="
                  interests.includes(topic.id)
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                "
                @click="toggleInterest(topic.id)"
              >
                <Check v-if="interests.includes(topic.id)" class="h-3.5 w-3.5" />
                <span>{{ topic.labelUz }}</span>
              </button>
            </div>
          </div>
        </section>

        <p
          v-if="errorMsg"
          class="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
        >
          {{ errorMsg }}
        </p>
      </div>
    </main>

    <!-- Pastki bosh barmoq zonasidagi asosiy tugma -->
    <footer
      class="border-t border-slate-200 bg-white px-4 pt-3 safe-pb dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mx-auto max-w-lg">
        <BaseButton
          variant="primary"
          size="lg"
          full-width
          :disabled="!canProceed"
          :loading="auth.loading"
          @click="handleNext"
        >
          {{ step < 3 ? 'Davom etish' : 'Tayyor! Boshlash' }}
        </BaseButton>
      </div>
    </footer>
  </div>
</template>
