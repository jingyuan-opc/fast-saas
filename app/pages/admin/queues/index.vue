<template>
  <div class="queues-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">队列管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        监控系统中所有队列的状态和Worker负载情况
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 刷新和自动刷新控制 -->
        <div class="flex gap-3 items-center">
          <UButton 
            variant="ghost" 
            size="sm" 
            icon="lucide:refresh-cw" 
            :loading="loading" 
            @click="handleRefresh"
          >
            刷新
          </UButton>
          <UDivider orientation="vertical" class="h-6" />
          <div class="flex items-center gap-2">
            <USwitch v-model="autoRefresh" size="sm" />
            <span class="text-sm text-gray-600 dark:text-gray-400">自动刷新</span>
          </div>
          <span v-if="autoRefresh" class="text-xs text-gray-500 dark:text-gray-500">({{ refreshInterval }}秒)</span>
        </div>
      </div>
    </div>

    <!-- 队列概览卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <UCard class="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 border-blue-200 dark:border-blue-700">
        <div class="p-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-blue-600 dark:text-blue-400 font-medium">总队列数</p>
              <h3 class="text-3xl font-bold text-blue-900 dark:text-blue-200">{{ totalQueues }}</h3>
            </div>
            <div class="bg-blue-200 dark:bg-blue-800 rounded-full p-3">
              <Icon name="lucide:queue" class="w-6 h-6 text-blue-700 dark:text-blue-300" />
            </div>
          </div>
        </div>
      </UCard>

      <UCard class="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 border-green-200 dark:border-green-700">
        <div class="p-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-green-600 dark:text-green-400 font-medium">等待中任务</p>
              <h3 class="text-3xl font-bold text-green-900 dark:text-green-200">{{ totalWaiting }}</h3>
            </div>
            <div class="bg-green-200 dark:bg-green-800 rounded-full p-3">
              <Icon name="lucide:clock" class="w-6 h-6 text-green-700 dark:text-green-300" />
            </div>
          </div>
        </div>
      </UCard>

      <UCard class="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/30 dark:to-orange-800/30 border-orange-200 dark:border-orange-700">
        <div class="p-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-orange-600 dark:text-orange-400 font-medium">处理中任务</p>
              <h3 class="text-3xl font-bold text-orange-900 dark:text-orange-200">{{ totalActive }}</h3>
            </div>
            <div class="bg-orange-200 dark:bg-orange-800 rounded-full p-3">
              <Icon name="lucide:activity" class="w-6 h-6 text-orange-700 dark:text-orange-300" />
            </div>
          </div>
        </div>
      </UCard>

      <UCard class="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 border-purple-200 dark:border-purple-700">
        <div class="p-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-purple-600 dark:text-purple-400 font-medium">总Worker数</p>
              <h3 class="text-3xl font-bold text-purple-900 dark:text-purple-200">{{ totalWorkers }}</h3>
            </div>
            <div class="bg-purple-200 dark:bg-purple-800 rounded-full p-3">
              <Icon name="lucide:cpu" class="w-6 h-6 text-purple-700 dark:text-purple-300" />
            </div>
          </div>
        </div>
      </UCard>
    </div>

    <!-- 队列列表 -->
    <UCard class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">队列详情</h2>
      </div>
      
      <div class="overflow-x-auto">
        <UTable :data="queues" :columns="columns" :loading="loading">
          <template #cell(utilization)=scope>
            <div class="flex items-center gap-2">
              <div class="w-24 h-4 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div 
                  class="h-full rounded-full transition-all duration-300"
                  :class="getUtilizationColor(scope.row.worker?.utilization || 0)"
                  :style="{ width: `${Math.min(scope.row.worker?.utilization || 0, 100)}%` }"
                ></div>
              </div>
              <span class="text-sm font-medium">{{ Math.round(scope.row.worker?.utilization || 0) }}%</span>
            </div>
          </template>
          <template #cell(actions)=scope>
            <UDropdown>
              <UDropdownTrigger as-child>
                <UButton variant="ghost" size="sm" icon="lucide:ellipsis-vertical" class="h-8 w-8 p-0" />
              </UDropdownTrigger>
              <UDropdownMenu align="end">
                <UDropdownItem icon="lucide:eye">查看详情</UDropdownItem>
              </UDropdownMenu>
            </UDropdown>
          </template>
        </UTable>
      </div>
    </UCard>

    <!-- 队列Worker负载详情 -->
    <UCard class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">Worker负载详情</h2>
      </div>
      <div class="p-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div v-for="queue in queues" :key="queue.name" class="space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-sm font-medium">{{ queue.name }}</span>
              <span class="text-sm text-gray-500 dark:text-gray-400">
                {{ queue.worker?.activeJobs || 0 }}/{{ queue.worker?.concurrency || 0 }} 活跃
              </span>
            </div>
            <div class="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div 
                class="h-full rounded-full transition-all duration-300"
                :class="getUtilizationColor(queue.worker?.utilization || 0)"
                :style="{ width: `${Math.min(queue.worker?.utilization || 0, 100)}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import type { TableColumn } from '@nuxt/ui'

// 页面元数据
definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

// 响应式数据
const { $api } = useNuxtApp()
const toast = useToast()

const loading = ref(false)
const queues = ref<any[]>([])
const autoRefresh = ref(false)
const refreshInterval = ref(10)
let refreshTimer: number | null = null

// 计算属性
const totalQueues = computed(() => queues.value.length)
const totalWaiting = computed(() => {
  return queues.value.reduce((sum, queue) => sum + (queue.waiting || 0), 0)
})
const totalActive = computed(() => {
  return queues.value.reduce((sum, queue) => sum + (queue.active || 0), 0)
})
const totalWorkers = computed(() => {
  return queues.value.filter(queue => queue.worker).length
})

// 表格列配置
const columns: TableColumn<any>[] = [
  { 
    accessorKey: 'name', 
    header: '队列名称', 
    size: 200, 
    enableSorting: true 
  },
  { 
    accessorKey: 'waiting', 
    header: '等待中', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.waiting || 0)
  },
  { 
    accessorKey: 'active', 
    header: '处理中', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.active || 0)
  },
  { 
    accessorKey: 'completed', 
    header: '已完成', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.completed || 0)
  },
  { 
    accessorKey: 'failed', 
    header: '已失败', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.failed || 0)
  },
  { 
    accessorKey: 'delayed', 
    header: '延迟中', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => h('span', { class: 'font-medium' }, row.original.delayed || 0)
  },
  { 
    header: 'Worker负载', 
    accessorKey: 'worker.concurrency', 
    size: 150, 
    enableSorting: false,
    cell: ({ row }) => {
      if (!row.original.worker) {
        return h('span', { class: 'text-gray-500 dark:text-gray-400' }, 'N/A')
      }
      return h('span', {
        class: 'font-medium'
      }, `${row.original.worker.activeJobs}/${row.original.worker.concurrency}`)
    }
  },
  { 
    header: '负载率', 
    size: 120, 
    enableSorting: false,
    cell: ({ row }) => {
      if (!row.original.worker) {
        return h('span', { class: 'text-gray-500 dark:text-gray-400' }, 'N/A')
      }
      return h('span', {
        class: 'font-medium'
      }, `${Math.round(row.original.worker.utilization || 0)}%`)
    }
  },
  { 
    header: '利用率', 
    size: 160, 
    enableSorting: false,
    cell: ({ row }) => {
      if (!row.original.worker) {
        return h('span', { class: 'text-gray-500 dark:text-gray-400' }, 'N/A')
      }
      return h('div', {
        class: 'flex items-center gap-2'
      }, [
        h('div', {
          class: 'w-16 h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden'
        }, [
          h('div', {
            class: ['h-full rounded-full transition-all duration-300', getUtilizationColor(row.original.worker.utilization || 0)],
            style: { width: `${Math.min(row.original.worker.utilization || 0, 100)}%` }
          })
        ]),
        h('span', { class: 'text-sm font-medium' }, `${Math.round(row.original.worker.utilization || 0)}%`)
      ])
    }
  }
]

// 获取队列数据
const fetchQueues = async () => {
  try {
    loading.value = true
    const data = await $api.get('/api/admin/queues')
    queues.value = data || []
  } catch (error: any) {
    console.error('Failed to fetch queues:', error)
  } finally {
    loading.value = false
  }
}

// 手动刷新
const handleRefresh = () => {
  fetchQueues()
}

// 自动刷新管理
const startAutoRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
  }
  refreshTimer = window.setInterval(() => {
    if (autoRefresh.value) {
      fetchQueues()
    }
  }, refreshInterval.value * 1000)
}

const stopAutoRefresh = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}

// 获取利用率颜色
const getUtilizationColor = (utilization: number) => {
  if (utilization < 30) return 'bg-green-500 dark:bg-green-600'
  if (utilization < 70) return 'bg-yellow-500 dark:bg-yellow-600'
  return 'bg-red-500 dark:bg-red-600'
}

// 监听自动刷新变化
watch(autoRefresh, (newValue) => {
  if (newValue) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
})

// 组件挂载
onMounted(() => {
  fetchQueues()
  if (autoRefresh.value) {
    startAutoRefresh()
  }
})

// 组件卸载
onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<style scoped>
.queues-management {
  @media (max-width: 768px) {
    .table-responsive {
      overflow-x: auto;
    }
  }
}
</style>
