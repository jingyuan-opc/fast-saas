<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">运营数据</h1>
      <UButton @click="loadData" :loading="loading" variant="outline">
        <Icon name="lucide:refresh-cw" class="w-4 h-4" />
        刷新
      </UButton>
    </div>

    <UCard>
      <div class="flex flex-wrap gap-4 items-center">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium text-gray-600 dark:text-gray-400">时间范围:</span>
          <USelectMenu
            v-model="timeRange"
            :items="timeRangeOptions"
            value-key="value"
            label-key="label"
            size="sm"
          />
        </div>

        <div v-if="timeRange === 'custom'" class="flex items-center gap-2">
          <UInput
            v-model="customDateRange.start"
            type="date"
            placeholder="开始日期"
            size="sm"
            class="w-40"
          />
          <span class="text-gray-500">至</span>
          <UInput
            v-model="customDateRange.end"
            type="date"
            placeholder="结束日期"
            size="sm"
            class="w-40"
          />
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm font-medium text-gray-600 dark:text-gray-400">统计粒度:</span>
          <USelectMenu
            v-model="granularity"
            :items="granularityOptions"
             value-key="value"
            label-key="label"
            size="sm"
          />
        </div>

        <UButton @click="handleFilterChange" size="sm">查询</UButton>
      </div>
    </UCard>

    <div class="grid grid-cols-1 lg:grid-cols-1 gap-6">
      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <Icon name="lucide:users" class="w-5 h-5 text-blue-500" />
            <h3 class="text-lg font-semibold">用户趋势</h3>
          </div>
        </template>
        <div class="h-80">
          <Line v-if="analyticsData" :data="usersChartData" :options="chartOptions" />
          <div v-else class="flex items-center justify-center h-full text-gray-400">
            加载中...
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <Icon name="lucide:bot" class="w-5 h-5 text-green-500" />
            <h3 class="text-lg font-semibold">AI Sessions 趋势</h3>
          </div>
        </template>
        <div class="h-80">
          <Line v-if="analyticsData" :data="aiSessionsChartData" :options="chartOptions" />
          <div v-else class="flex items-center justify-center h-full text-gray-400">
            加载中...
          </div>
        </div>
      </UCard>

      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <Icon name="lucide:credit-card" class="w-5 h-5 text-yellow-500" />
            <h3 class="text-lg font-semibold">支付趋势</h3>
          </div>
        </template>
        <div class="h-80">
          <Line v-if="analyticsData" :data="paymentsChartData" :options="chartOptions" />
          <div v-else class="flex items-center justify-center h-full text-gray-400">
            加载中...
          </div>
        </div>
      </UCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import type { AnalyticsData } from '@@/shared/types/analytics'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

const { $api } = useNuxtApp()

const loading = ref(false)
const analyticsData = ref<AnalyticsData | null>(null)

const timeRange = ref('30d')
const customDateRange = ref({
  start: '',
  end: ''
})
const granularity = ref('daily')

const timeRangeOptions = [
  { label: '最近7天', value: '7d' },
  { label: '最近30天', value: '30d' },
  { label: '最近90天', value: '90d' },
  { label: '自定义', value: 'custom' }
]

const granularityOptions = [
  { label: '按日统计', value: 'daily' },
  { label: '按月统计', value: 'monthly' }
]

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
      labels: {
        color: '#6b7280'
      }
    },
    tooltip: {
      mode: 'index' as const,
      intersect: false
    }
  },
  scales: {
    x: {
      grid: {
        color: 'rgba(107, 114, 128, 0.1)'
      },
      ticks: {
        color: '#6b7280'
      }
    },
    y: {
      beginAtZero: true,
      grid: {
        color: 'rgba(107, 114, 128, 0.1)'
      },
      ticks: {
        color: '#6b7280'
      }
    }
  },
  interaction: {
    mode: 'nearest' as const,
    axis: 'x' as const,
    intersect: false
  }
}))

const usersChartData = computed(() => {
  if (!analyticsData.value) return { labels: [], datasets: [] }

  const labels = analyticsData.value.users.map(item => item.date)
  const data = analyticsData.value.users.map(item => item.count)

  return {
    labels,
    datasets: [{
      label: '新增用户数',
      data,
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.4
    }]
  }
})

const aiSessionsChartData = computed(() => {
  if (!analyticsData.value) return { labels: [], datasets: [] }

  const taskTypes = [...new Set(analyticsData.value.aiSessions.map(item => item.taskType))]
  const labels = [...new Set(analyticsData.value.aiSessions.map(item => item.date))].sort()

  const colors = [
    'rgb(34, 197, 94)',
    'rgb(168, 85, 247)',
    'rgb(249, 115, 22)',
    'rgb(236, 72, 153)',
    'rgb(14, 165, 233)'
  ]

  const datasets = taskTypes.map((taskType, index) => {
    const color = colors[index % colors.length]
    const data = labels.map(date => {
      const item = analyticsData.value!.aiSessions.find(
        s => s.date === date && s.taskType === taskType
      )
      return item ? item.count : 0
    })

    return {
      label: taskType,
      data,
      borderColor: color,
      backgroundColor: color.replace('rgb', 'rgba').replace(')', ', 0.1)'),
      fill: true,
      tension: 0.4
    }
  })

  return { labels, datasets }
})

const paymentsChartData = computed(() => {
  if (!analyticsData.value) return { labels: [], datasets: [] }

  const labels = analyticsData.value.payments.map(item => item.date)
  const data = analyticsData.value.payments.map(item => item.count)

  return {
    labels,
    datasets: [{
      label: '支付成功数',
      data,
      borderColor: 'rgb(234, 179, 8)',
      backgroundColor: 'rgba(234, 179, 8, 0.1)',
      fill: true,
      tension: 0.4
    }]
  }
})

const loadData = async () => {
  try {
    loading.value = true
    const params: any = {
      timeRange: timeRange.value,
      granularity: granularity.value
    }

    if (timeRange.value === 'custom' && customDateRange.value.start && customDateRange.value.end) {
      params.startDate = customDateRange.value.start
      params.endDate = customDateRange.value.end
    }

    analyticsData.value = await $api.get<AnalyticsData>('/api/admin/analytics', { query: params })
  } catch (error) {
    console.error('Failed to load analytics data:', error)
  } finally {
    loading.value = false
  }
}

const handleFilterChange = () => {
  if (timeRange.value === 'custom') {
    if (!customDateRange.value.start || !customDateRange.value.end) {
      return
    }
  }
  loadData()
}

onMounted(() => {
  loadData()
})
</script>
