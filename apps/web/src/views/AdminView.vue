<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Trash2,
  Sparkles,
  Upload,
  Users,
  Activity,
  Flag,
} from 'lucide-vue-next';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
} from 'chart.js';
import { Bar } from 'vue-chartjs';
import { apiFetch } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import BaseButton from '@/components/common/BaseButton.vue';

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

type AdminTab = 'overview' | 'sample' | 'create' | 'queues' | 'students';
const activeTab = ref<AdminTab>('overview');
const loading = ref(false);

interface PoolBucket {
  skill: string;
  type: string;
  band: number;
  status: string;
  _count: { _all: number };
}

interface SampleItem {
  id: string;
  skill: string;
  type: string;
  band: number;
  topic: string;
  status: string;
  payload: { title?: string };
}

interface StudentRow {
  id: string;
  name: string | null;
  email: string;
  targetBand: number;
  xp: number;
  level: number;
  estimatedBands?: { overall?: number | null } | null;
  streak?: { currentStreak: number } | null;
  _count: { attempts: number };
}

interface SubmissionRow {
  id: string;
  kind: 'writing' | 'speaking';
  taskOrPart: string;
  text: string;
  aiBand: number | null;
  adminOverrideBand: number | null;
  userLabel: string;
}

const poolMatrix = ref<PoolBucket[]>([]);
const dailyCosts = ref<Array<{ date: string; costUsd: number }>>([]);
const dailyJobs = ref<Array<{ date: string; created: number; rejected: number }>>([]);
const queues = ref<Record<string, Record<string, number>>>({});
const topReported = ref<
  Array<{
    contentItemId: string;
    openReports: number;
    item: { skill: string; type: string; band: number; topic: string; status: string } | null;
  }>
>([]);
const dailySamples = ref<SampleItem[]>([]);
const students = ref<StudentRow[]>([]);
const submissions = ref<SubmissionRow[]>([]);

// Qo'lda AI yaratish formasi
const genSkill = ref<'READING' | 'LISTENING'>('READING');
const genType = ref('tfng');
const genBand = ref(6.5);
const genTopic = ref('Environment');

// Ommaviy JSON/CSV import
const importFormat = ref<'json' | 'csv'>('json');
const importRaw = ref(
  JSON.stringify(
    [
      {
        skill: 'READING',
        type: 'tfng',
        band: 6.5,
        topic: 'Technology',
        cefr: 'B2+',
        payload: { title: 'Imported AI Ethics Passage' },
      },
    ],
    null,
    2
  )
);

const totalPoolCount = computed(() =>
  poolMatrix.value.reduce((s, r) => s + r._count._all, 0)
);
const totalCost7d = computed(() =>
  dailyCosts.value.reduce((s, d) => s + d.costUsd, 0).toFixed(2)
);
const totalJobs7d = computed(() =>
  dailyJobs.value.reduce((s, d) => s + d.created, 0)
);
const totalRejected7d = computed(() =>
  dailyJobs.value.reduce((s, d) => s + d.rejected, 0)
);

const costChartData = computed(() => ({
  labels: dailyCosts.value.map((d) => d.date.slice(5)),
  datasets: [
    {
      label: 'Kunlik AI/TTS xarajati ($)',
      data: dailyCosts.value.map((d) => d.costUsd),
      backgroundColor: '#2563EB',
      borderRadius: 6,
    },
  ],
}));

const costChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' as const } },
};

function loadDemoAdminData() {
  poolMatrix.value = [
    { skill: 'READING', type: 'tfng', band: 6.5, status: 'ACTIVE', _count: { _all: 14 } },
    { skill: 'READING', type: 'sentence_completion', band: 6.0, status: 'BETA', _count: { _all: 11 } },
    { skill: 'LISTENING', type: 'form_completion', band: 6.0, status: 'ACTIVE', _count: { _all: 13 } },
    { skill: 'LISTENING', type: 'map_labelling', band: 6.5, status: 'BETA', _count: { _all: 12 } },
  ];
  dailyCosts.value = [
    { date: '2026-12-10', costUsd: 0.42 },
    { date: '2026-12-11', costUsd: 0.68 },
    { date: '2026-12-12', costUsd: 0.55 },
    { date: '2026-12-13', costUsd: 0.91 },
    { date: '2026-12-14', costUsd: 0.74 },
    { date: '2026-12-15', costUsd: 0.39 },
  ];
  dailyJobs.value = [
    { date: '2026-12-14', created: 42, rejected: 3 },
    { date: '2026-12-15', created: 28, rejected: 2 },
  ];
  queues.value = {
    'content-generation': { waiting: 2, active: 1, completed: 98, failed: 1 },
    'tts-media': { waiting: 0, active: 1, completed: 49, failed: 0 },
    'ai-grading': { waiting: 1, active: 0, completed: 24, failed: 0 },
  };
  topReported.value = [
    {
      contentItemId: 'cnt-rep-1',
      openReports: 2,
      item: {
        skill: 'READING',
        type: 'ynng',
        band: 7.0,
        topic: 'Science',
        status: 'BETA',
      },
    },
  ];
  dailySamples.value = [
    {
      id: 'sample-1',
      skill: 'READING',
      type: 'tfng',
      band: 6.5,
      topic: 'Environment',
      status: 'BETA',
      payload: { title: 'Vertical Farming in Dense Cities' },
    },
    {
      id: 'sample-2',
      skill: 'LISTENING',
      type: 'map_labelling',
      band: 6.5,
      topic: 'Education',
      status: 'BETA',
      payload: { title: 'Greenfield Campus Eco-Park' },
    },
  ];
  students.value = [
    {
      id: 'st-1',
      name: auth.user?.name || 'Madina',
      email: auth.user?.email || 'student@ielts.uz',
      targetBand: auth.user?.targetBand ?? 7.0,
      xp: auth.user?.xp ?? 120,
      level: auth.user?.level ?? 2,
      estimatedBands: auth.user?.estimatedBands ?? { overall: 5.5 },
      streak: { currentStreak: 3 },
      _count: { attempts: 14 },
    },
  ];
  submissions.value = [
    {
      id: 'sub-w-1',
      kind: 'writing',
      taskOrPart: 'task1_full',
      text: 'Overall, public transit rose steadily from 32% to 54% while private car use fell sharply...',
      aiBand: 6.5,
      adminOverrideBand: null,
      userLabel: auth.user?.name || 'Madina',
    },
    {
      id: 'sub-s-1',
      kind: 'speaking',
      taskOrPart: 'part2_cue_card',
      text: 'Recently I started carrying my own reusable bottle to university every day...',
      aiBand: 6.0,
      adminOverrideBand: null,
      userLabel: auth.user?.name || 'Madina',
    },
  ];
}

async function loadAll() {
  loading.value = true;
  try {
    if (auth.isDemoMode) {
      loadDemoAdminData();
      return;
    }

    const [ov, samp, studs, subs] = await Promise.all([
      apiFetch<{
        poolMatrix: PoolBucket[];
        dailyCosts: Array<{ date: string; costUsd: number }>;
        dailyJobs: Array<{ date: string; created: number; rejected: number }>;
        queues: Record<string, Record<string, number>>;
        topReported: typeof topReported.value;
      }>('/api/admin/overview'),
      apiFetch<{ items: SampleItem[] }>('/api/admin/daily-sample'),
      apiFetch<{ students: StudentRow[] }>('/api/admin/students'),
      apiFetch<{
        writing: Array<{
          id: string;
          taskType: string;
          essayText: string;
          overallBand: number | null;
          adminOverrideBand: number | null;
          user: { name: string | null; email: string };
        }>;
        speaking: Array<{
          id: string;
          part: string;
          transcript: string | null;
          overallBand: number | null;
          adminOverrideBand: number | null;
          user: { name: string | null; email: string };
        }>;
      }>('/api/admin/submissions'),
    ]);

    poolMatrix.value = ov.poolMatrix;
    dailyCosts.value = ov.dailyCosts;
    dailyJobs.value = ov.dailyJobs;
    queues.value = ov.queues;
    topReported.value = ov.topReported;
    dailySamples.value = samp.items;
    students.value = studs.students;
    submissions.value = [
      ...subs.writing.map((w) => ({
        id: w.id,
        kind: 'writing' as const,
        taskOrPart: w.taskType,
        text: w.essayText,
        aiBand: w.overallBand,
        adminOverrideBand: w.adminOverrideBand,
        userLabel: w.user.name || w.user.email,
      })),
      ...subs.speaking.map((s) => ({
        id: s.id,
        kind: 'speaking' as const,
        taskOrPart: s.part,
        text: s.transcript || '[Transkript kutilmoqda]',
        aiBand: s.overallBand,
        adminOverrideBand: s.adminOverrideBand,
        userLabel: s.user.name || s.user.email,
      })),
    ];
  } catch {
    loadDemoAdminData();
  } finally {
    loading.value = false;
  }
}

async function approveItem(id: string) {
  if (!auth.isDemoMode) {
    await apiFetch(`/api/admin/content/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACTIVE' }),
    });
  }
  const target = dailySamples.value.find((i) => i.id === id);
  if (target) target.status = 'ACTIVE';
  ui.showToast('Mashq ACTIVE holatiga tasdiqlandi', 'success');
}

async function retireItem(id: string) {
  if (!auth.isDemoMode) {
    await apiFetch(`/api/admin/content/${id}`, { method: 'DELETE' });
  }
  dailySamples.value = dailySamples.value.filter((i) => i.id !== id);
  ui.showToast('Mashq RETIRED holatiga o‘tkazildi', 'info');
}

async function triggerManualGenerate() {
  if (auth.isDemoMode) {
    ui.showToast(
      `Navbatga qo‘shildi: ${genSkill.value}/${genType.value} Band ${genBand.value}`,
      'success'
    );
    return;
  }
  await apiFetch('/api/content/generate', {
    method: 'POST',
    body: JSON.stringify({
      skill: genSkill.value,
      type: genType.value,
      band: genBand.value,
      topic: genTopic.value,
    }),
  });
  ui.showToast('AI yaratish vazifasi BullMQ navbatiga qo‘shildi', 'success');
}

async function runBulkImport() {
  if (auth.isDemoMode) {
    try {
      const count =
        importFormat.value === 'json'
          ? (JSON.parse(importRaw.value) as unknown[]).length
          : Math.max(0, importRaw.value.trim().split('\n').length - 1);
      ui.showToast(`${count} ta mashq muvaffaqiyatli import qilindi (demo)`, 'success');
    } catch {
      ui.showToast('JSON formatini tekshiring', 'error');
    }
    return;
  }

  const body =
    importFormat.value === 'json'
      ? { format: 'json', items: JSON.parse(importRaw.value) }
      : { format: 'csv', csvText: importRaw.value };

  const res = await apiFetch<{ imported: number; failed: number }>(
    '/api/admin/content/import',
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
  ui.showToast(`Import: ${res.imported} ta qo‘shildi, ${res.failed} ta xato`, 'success');
}

async function saveManualGrade(sub: SubmissionRow, band: number) {
  if (!auth.isDemoMode) {
    await apiFetch(`/api/admin/submissions/${sub.kind}/${sub.id}/grade`, {
      method: 'PATCH',
      body: JSON.stringify({ band }),
    });
  }
  sub.adminOverrideBand = band;
  ui.showToast(`Qo‘lda baho saqlandi: Band ${band.toFixed(1)}`, 'success');
}

onMounted(() => {
  void loadAll();
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <header
      class="border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center gap-3 shrink-0">
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 cursor-pointer"
            @click="router.push('/profile')"
          >
            <ArrowLeft class="h-4 w-4" />
          </button>
          <div>
            <h1 class="text-lg font-extrabold">IELTS Ustoz — Admin Panel</h1>
            <p class="text-xs text-slate-500">
              Content Engine monitoringi, kalibrlash, import va o‘quvchilar
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            v-for="tab in [
              { id: 'overview', label: 'Monitoring & Xarajat', icon: BarChart3 },
              { id: 'sample', label: '5% Tekshiruv', icon: CheckCircle2 },
              { id: 'create', label: 'AI & Import', icon: Upload },
              { id: 'queues', label: 'Navbat & Shikoyat', icon: Activity },
              { id: 'students', label: 'O‘quvchilar & Baho', icon: Users },
            ]"
            :key="tab.id"
            type="button"
            class="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition cursor-pointer"
            :class="
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            "
            @click="activeTab = tab.id as AdminTab"
          >
            <component :is="tab.icon" class="h-4 w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl space-y-6 p-6">
      <!-- 1. Monitoring & Xarajatlar -->
      <template v-if="activeTab === 'overview'">
        <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="text-xs text-slate-500">Pool jami mashqlar</p>
            <p class="mt-1 text-2xl font-black">{{ totalPoolCount }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="text-xs text-slate-500">7 kunlik yaratilgan</p>
            <p class="mt-1 text-2xl font-black text-emerald-600">{{ totalJobs7d }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="text-xs text-slate-500">7 kunlik rad etilgan</p>
            <p class="mt-1 text-2xl font-black text-rose-600">{{ totalRejected7d }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="text-xs text-slate-500">7 kunlik AI/TTS xarajat</p>
            <p class="mt-1 text-2xl font-black text-blue-600">${{ totalCost7d }}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <!-- Pool to'liqligi jadvali -->
          <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 class="mb-3 text-sm font-bold">Pool to‘liqligi (Ko‘nikma × Tur × Band)</h2>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <tr>
                    <th class="py-2">Ko‘nikma</th>
                    <th class="py-2">Tur</th>
                    <th class="py-2">Band</th>
                    <th class="py-2">Holat</th>
                    <th class="py-2 text-right">Soni</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr v-for="(row, i) in poolMatrix" :key="i">
                    <td class="py-2 font-bold">{{ row.skill }}</td>
                    <td class="py-2">{{ row.type }}</td>
                    <td class="py-2">{{ row.band.toFixed(1) }}</td>
                    <td class="py-2">
                      <span
                        class="rounded-lg px-2 py-0.5 text-[10px] font-bold"
                        :class="
                          row.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        "
                      >
                        {{ row.status }}
                      </span>
                    </td>
                    <td class="py-2 text-right font-extrabold">{{ row._count._all }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Xarajat grafigi -->
          <div class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 class="mb-3 text-sm font-bold">Kunlik AI / TTS xarajat grafigi (USD)</h2>
            <div class="relative h-64 w-full">
              <Bar :data="costChartData" :options="costChartOptions" />
            </div>
          </div>
        </div>
      </template>

      <!-- 2. Har kuni tasodifiy 5% tekshiruv -->
      <section
        v-else-if="activeTab === 'sample'"
        class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 class="mb-4 text-sm font-bold">
          Bugungi tasodifiy 5% tekshiruv ro‘yxati ({{ dailySamples.length }} ta)
        </h2>
        <div class="space-y-3">
          <div
            v-for="item in dailySamples"
            :key="item.id"
            class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
          >
            <div>
              <p class="text-sm font-bold">
                {{ item.payload?.title || `${item.skill} · ${item.type}` }}
              </p>
              <p class="text-xs text-slate-500">
                {{ item.skill }} · {{ item.type }} · Band {{ item.band.toFixed(1) }} ·
                {{ item.topic }} · Holat: <strong>{{ item.status }}</strong>
              </p>
            </div>
            <div class="flex gap-2">
              <BaseButton variant="primary" size="md" @click="approveItem(item.id)">
                <CheckCircle2 class="h-4 w-4" />
                <span>Tasdiqlash</span>
              </BaseButton>
              <BaseButton variant="danger" size="md" @click="retireItem(item.id)">
                <Trash2 class="h-4 w-4" />
                <span>O‘chirish</span>
              </BaseButton>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Qo'lda AI yaratish & JSON/CSV Ommaviy Import -->
      <div v-else-if="activeTab === 'create'" class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section class="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="flex items-center gap-2 text-sm font-bold">
            <Sparkles class="h-4 w-4 text-blue-600" />
            <span>Qo‘lda AI bilan yaratish</span>
          </h2>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="mb-1 block font-semibold">Ko‘nikma</label>
              <select v-model="genSkill" class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-800">
                <option value="READING">READING</option>
                <option value="LISTENING">LISTENING</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block font-semibold">Tur</label>
              <input v-model="genType" class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label class="mb-1 block font-semibold">Band</label>
              <input v-model.number="genBand" type="number" step="0.5" min="4" max="8.5" class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label class="mb-1 block font-semibold">Mavzu</label>
              <input v-model="genTopic" class="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>

          <BaseButton variant="primary" size="lg" full-width @click="triggerManualGenerate">
            AI bilan yaratish
          </BaseButton>
        </section>

        <section class="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold">JSON / CSV (Excel) Ommaviy Import</h2>
            <select v-model="importFormat" class="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800">
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
            </select>
          </div>
          <textarea
            v-model="importRaw"
            rows="7"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <BaseButton variant="secondary" size="lg" full-width @click="runBulkImport">
            <Upload class="h-4 w-4" />
            <span>Import qilish</span>
          </BaseButton>
        </section>
      </div>

      <!-- 4. BullMQ Navbat & Shikoyatlar -->
      <div v-else-if="activeTab === 'queues'" class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="mb-3 text-sm font-bold">BullMQ Navbat holati</h2>
          <div class="space-y-3">
            <div
              v-for="(counts, name) in queues"
              :key="name"
              class="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/70"
            >
              <p class="text-xs font-extrabold">{{ name }}</p>
              <div class="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
                <div class="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <p class="text-[10px] text-slate-400">Kutmoqda</p>
                  <p class="font-bold">{{ counts.waiting ?? 0 }}</p>
                </div>
                <div class="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <p class="text-[10px] text-slate-400">Jarayonda</p>
                  <p class="font-bold text-blue-600">{{ counts.active ?? 0 }}</p>
                </div>
                <div class="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <p class="text-[10px] text-slate-400">Tayyor</p>
                  <p class="font-bold text-emerald-600">{{ counts.completed ?? 0 }}</p>
                </div>
                <div class="rounded-xl bg-white p-2 dark:bg-slate-900">
                  <p class="text-[10px] text-slate-400">Xato</p>
                  <p class="font-bold text-rose-600">{{ counts.failed ?? 0 }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="mb-3 flex items-center gap-2 text-sm font-bold">
            <Flag class="h-4 w-4 text-rose-500" />
            <span>Eng ko‘p shikoyat qilingan mashqlar</span>
          </h2>
          <div class="space-y-2.5">
            <div
              v-for="rep in topReported"
              :key="rep.contentItemId"
              class="flex items-center justify-between rounded-2xl border border-slate-200 p-3 text-xs dark:border-slate-800"
            >
              <div>
                <p class="font-bold">
                  {{ rep.item?.skill }} · {{ rep.item?.type }} (Band {{ rep.item?.band }})
                </p>
                <p class="text-slate-500">ID: {{ rep.contentItemId }}</p>
              </div>
              <span class="rounded-xl bg-rose-100 px-2.5 py-1 font-extrabold text-rose-700">
                {{ rep.openReports }} ta shikoyat
              </span>
            </div>
          </div>
        </section>
      </div>

      <!-- 5. O'quvchilar va Writing/Speaking Qo'lda Baholash -->
      <div v-else class="space-y-6">
        <section class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="mb-3 text-sm font-bold">O‘quvchilar ro‘yxati</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th class="py-2">Ism / Email</th>
                  <th class="py-2">Maqsad</th>
                  <th class="py-2">Taxminiy Band</th>
                  <th class="py-2">XP / Daraja</th>
                  <th class="py-2">Urinishlar</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                <tr v-for="st in students" :key="st.id">
                  <td class="py-2.5 font-bold">{{ st.name || st.email }}</td>
                  <td class="py-2.5">{{ st.targetBand.toFixed(1) }}</td>
                  <td class="py-2.5">{{ st.estimatedBands?.overall?.toFixed(1) ?? '—' }}</td>
                  <td class="py-2.5">{{ st.xp }} XP (Lvl {{ st.level }})</td>
                  <td class="py-2.5">{{ st._count.attempts }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 class="mb-3 text-sm font-bold">Writing & Speaking javoblarini qo‘lda baholash</h2>
          <div class="space-y-3">
            <div
              v-for="sub in submissions"
              :key="sub.id"
              class="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs font-extrabold">
                  {{ sub.userLabel }} · {{ sub.kind.toUpperCase() }} ({{ sub.taskOrPart }})
                </p>
                <span class="text-xs text-slate-500">
                  AI baho: <strong>{{ sub.aiBand?.toFixed(1) ?? '—' }}</strong> ·
                  Admin: <strong>{{ sub.adminOverrideBand?.toFixed(1) ?? '—' }}</strong>
                </span>
              </div>
              <p class="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {{ sub.text }}
              </p>
              <div class="mt-3 flex items-center gap-2">
                <span class="text-xs font-semibold">Qo‘lda baho:</span>
                <button
                  v-for="b in [5.5, 6.0, 6.5, 7.0, 7.5, 8.0]"
                  :key="b"
                  type="button"
                  class="min-h-[36px] rounded-xl border px-2.5 text-xs font-bold cursor-pointer"
                  :class="
                    sub.adminOverrideBand === b
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  "
                  @click="saveManualGrade(sub, b)"
                >
                  {{ b.toFixed(1) }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>
