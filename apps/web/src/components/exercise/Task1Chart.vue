<script setup lang="ts">
import { computed } from 'vue';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
} from 'chart.js';
import { Bar, Line, Pie } from 'vue-chartjs';
import type { Task1ChartData } from '@ielts/shared';

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale
);

const props = defineProps<{
  chartData: Task1ChartData;
}>();

const PALETTE = ['#2563EB', '#F59E0B', '#10B981', '#8B5CF6'];

const formattedData = computed(() => ({
  labels: props.chartData.labels,
  datasets: props.chartData.datasets.map((ds, idx) => ({
    label: ds.label,
    data: ds.data,
    backgroundColor:
      props.chartData.chartType === 'pie'
        ? PALETTE
        : PALETTE[idx % PALETTE.length],
    borderColor: PALETTE[idx % PALETTE.length],
    borderWidth: props.chartData.chartType === 'line' ? 2.5 : 0,
    borderRadius: props.chartData.chartType === 'bar' ? 6 : 0,
    tension: 0.3,
  })),
}));

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom' as const,
      labels: { boxWidth: 12, font: { size: 11 } },
    },
  },
}));
</script>

<template>
  <div
    class="rounded-3xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
  >
    <p class="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">
      {{ chartData.title }}
      <span v-if="chartData.unit" class="text-slate-400">({{ chartData.unit }})</span>
    </p>
    <div class="relative h-52 w-full">
      <Bar
        v-if="chartData.chartType === 'bar'"
        :data="formattedData"
        :options="chartOptions"
      />
      <Line
        v-else-if="chartData.chartType === 'line'"
        :data="formattedData"
        :options="chartOptions"
      />
      <Pie
        v-else
        :data="formattedData"
        :options="chartOptions"
      />
    </div>
  </div>
</template>
