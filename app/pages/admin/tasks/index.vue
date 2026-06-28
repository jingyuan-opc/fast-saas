<template>
  <div class="task-management">
    <!-- 页面标题 -->
    <div class="mb-6">

      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的AI生成任务
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 任务类型筛选 -->
          <USelect
v-model="selectedTaskType" placeholder="选择任务类型" :items="taskTypeOptions" value-key="value" size="sm" class="w-40"
            @update:model-value="handleFilterChange" />

          <!-- 状态筛选 -->
          <USelect
v-model="selectedStatus" placeholder="选择状态" :items="statusOptions" value-key="value" size="sm" class="w-32"
            @update:model-value="handleFilterChange" />

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>
      </div>
    </div>

    <!-- 任务表格 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">任务列表</h2>
      </div>
      
      <UTable
        :data="tasks"
        :columns="columns"
        :loading="loading"
        :empty-state="{ icon: 'lucide:tasks', label: '暂无任务数据' }"
        :ui="{
          base:'big-table',
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }">
        
        <!-- 状态列 -->
        <template #status-cell="{ row }">
          <div class="inline-flex">
            <span :class="`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium `">
              {{ getStatusLabel(row.original.status) }}
            </span>
          </div>
        </template>
        
        <!-- 输入数据列 -->
        <template #inputData-cell="{ row }">
          <button class="text-blue-600 hover:text-blue-800 text-sm" @click="showJsonModal('Input Data', row.original.inputData as Record<string, unknown>)">
            查看输入数据
          </button>
        </template>
        
        <!-- 输出数据列 -->
        <template #outputData-cell="{ row }">
          <button class="text-blue-600 hover:text-blue-800 text-sm" @click="showJsonModal('Output Data', null, row.original.id)">
            查看输出数据
          </button>
        </template>
        
        <template #finallyResult-cell="{ row }">
          <button v-if="row.original.finallyResult" class="text-blue-600 hover:text-blue-800 text-sm" @click="showJsonModal('Final Result', row.original.finallyResult as Record<string, unknown>)">
            查看最终结果
          </button>
          <span v-else class="text-gray-400 text-sm">-</span>
        </template>
        
        <template #errorMessage-cell="{ row }">
          <button v-if="row.original.errorMessage" class="text-red-500 hover:text-red-700 text-sm" @click="showJsonModal('Error Message', row.original.errorMessage as Record<string, unknown>)">
            查看错误信息
          </button>
          <span v-else class="text-gray-400 text-sm">-</span>
        </template>
        
        <!-- 完成耗时列 -->
        <template #duration-cell="{ row }">
          <span v-if="row.original.completedAt && row.original.startedAt">
            {{ Math.floor((new Date(row.original.completedAt).getTime() - new Date(row.original.startedAt).getTime()) / 1000) }}s
          </span>
          <span v-else>-</span>
        </template>
        
        <!-- 创建时间列 -->
        <template #createdAt-cell="{ row }">
          <span class="text-gray-400 text-sm">{{ formatDate(row.original.createdAt) }}</span>
        </template>
        
        <!-- 操作列 -->
        <template #action-cell="{ row }">
          <div class="flex gap-1">
            <!-- 重试按钮 -->
            <button v-if="row.original.status === 'failed' && row.original.creditsRefunded === 'no'" 
                    class="text-blue-600 hover:text-blue-800 p-1" 
                    @click="handleRetryTask(row.original)"
                    title="重试任务">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
            
            <!-- 退还积分按钮 -->
            <button v-if="row.original.status === 'failed' && row.original.creditsRefunded === 'no'" 
                    class="text-green-600 hover:text-green-800 p-1" 
                    @click="handleRefundCredits(row.original)"
                    title="退还积分">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>
          </div>
        </template>
      </UTable>
      
      <!-- 分页组件 -->
      <div class="flex justify-end border-t border-gray-200 dark:border-gray-700 pt-4 px-4">
        <UPagination
          v-model:page="currentPage"
          v-model:items-per-page="pagination.pageSize"
          :total="pagination.totalCount"
          @update:page="handlePageChange"
          @update:items-per-page="handleItemsPerPageChange"
        />
      </div>
    </div>

    <!-- JSON查看模态框 -->
    <UModal v-model:open="showJsonModalOpen" :title="jsonModalTitle" :ui="{ content: 'max-w-3xl' }">
      <template #body>
        <div class="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg overflow-auto max-h-[60vh]">
          <pre class="text-sm text-gray-800 dark:text-gray-200">{{ formattedJson }}</pre>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">

import type { Task } from '~~/server/database/schema/schema'
import type { TableColumn } from '@nuxt/ui'
import { formatDate } from '@@/shared/utils/format'
// 页面元数据
definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

// 响应式样式
useHead({
  style: [
    {
      innerHTML: `
        @media (max-width: 768px) {
          .task-management .table-responsive {
            overflow-x: auto;
          }
        }
      `
    }
  ]
})

// 响应式数据
const { $api } = useNuxtApp()
const toast = useToast()

const loading = ref(false)
const tasks = ref<Task[]>([])
const pagination = ref({
  pageIndex: 0,
  pageSize: 10,
  totalCount: 0
})

// 当前页码（从1开始）
const currentPage = ref(1)

// 筛选条件
const selectedTaskType = ref<string | null>(null)
const selectedStatus = ref<string | null>(null)

// 模态框状态
const showJsonModalOpen = ref(false)
const jsonModalTitle = ref('')
const jsonModalContent = ref<Record<string, unknown> | null>(null)

// 表格列配置
const columns: TableColumn<Task>[] = [
  { accessorKey: 'id', header: 'ID', size: 80, enableSorting: true },
  { accessorKey: 'taskType', header: '任务类型', size: 120, enableSorting: true },
  { accessorKey: 'status', header: '状态', size: 100, enableSorting: true },
  { accessorKey: 'inputData', header: '输入数据', size: 150, enableSorting: false },
  { accessorKey: 'outputData', header: '输出数据', size: 150, enableSorting: false },
  { accessorKey: 'finallyResult', header: '最终结果', size: 150, enableSorting: false },
  { accessorKey: 'errorMessage', header: '错误信息', size: 150, enableSorting: false },
  { accessorKey: 'duration', header: '完成耗时(秒)', size: 120, enableSorting: true },
  { accessorKey: 'retryCount', header: '重试次数', size: 100, enableSorting: true },
  { accessorKey: 'createdAt', header: '创建时间', size: 180, enableSorting: true },
  { id: 'action', header: '操作', enableSorting: false, size: 100 }
]



// 选项配置
const statusOptions = [
  { label: '全部状态', value: null },
  { label: '待处理', value: 'pending' },
  { label: '处理中', value: 'processing' },
  { label: '已完成', value: 'completed' },
  { label: '失败', value: 'failed' },
  { label: '已取消', value: 'cancelled' }
]

const taskTypeOptions = [
  { label: '全部类型', value: null },
   { label: '图片生成', value: 'image_generation' },
  // 这里可以根据实际任务类型动态生成
]

// 格式化JSON数据
const formattedJson = computed(() => {
  if (!jsonModalContent.value) return '{}'
  try {
    return JSON.stringify(jsonModalContent.value, null, 2)
  } catch {
    return String(jsonModalContent.value)
  }
})

// 方法
const loadTasks = async () => {
  try {
    loading.value = true
    const params = {
      page: currentPage.value,
      limit: pagination.value.pageSize,
      status: selectedStatus.value || undefined,
      taskType: selectedTaskType.value || undefined
    }

    const response = await $api.get<{ items: Task[], pagination: { totalCount: number } }>('/api/admin/tasks', { query: params })
    tasks.value = response.items
    pagination.value = {
      ...pagination.value,
      totalCount: response.pagination.totalCount
    }
  } catch (error: unknown) {
    console.error('加载任务列表失败:', error)
    toast.add({
      title: '加载任务列表失败',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const handleFilterChange = () => {
  currentPage.value = 1
  loadTasks()
}

const handleRefresh = () => {
  loadTasks()
}

// 分页处理函数
const handlePageChange = (page: number) => {
  currentPage.value = page
  loadTasks()
}

const handleItemsPerPageChange = (itemsPerPage: number) => {
  pagination.value.pageSize = itemsPerPage
  currentPage.value = 1
  loadTasks()
}

const handleRetryTask = async (task: Task) => {
  try {
    await $api.post(`/api/admin/tasks/${task.id}/retry`)
    toast.add({
      title: '任务已重试',
      color: 'success'
    })
    // 重新加载任务列表
    loadTasks()
  } catch (error: unknown) {
    console.error('重试任务失败:', error)
  
  }
}

const handleRefundCredits = async (task: Task) => {
  try {
    const confirmed = confirm('确定要退还该任务的积分吗？')
    if (!confirmed) return

    await $api.post(`/api/admin/tasks/${task.id}/refund-credits`)
    toast.add({
      title: '积分退还成功',
      color: 'success'
    })
    // 重新加载任务列表
    loadTasks()
  } catch (error) {
    console.error('退还积分失败:', error)
   
  }
}

const showJsonModal = async (title: string, content: Record<string, unknown> | null, taskId?: number) => {
  jsonModalTitle.value = title
  if (taskId && title === 'Output Data') {
    try {
      loading.value = true
      const outputData = await $api.get<Record<string, unknown>>(`/api/admin/tasks/${taskId}/get`)
      jsonModalContent.value = outputData
    } catch (error) {
      console.error('获取任务输出数据失败:', error)
      jsonModalContent.value = content
    } finally {
      loading.value = false
    }
  } else {
    jsonModalContent.value = content
  }
  showJsonModalOpen.value = true
}

const getStatusColor = (status: string) => {
  const colorMap: Record<string, string> = {
    pending: 'primary',
    processing: 'warning',
    completed: 'success',
    failed: 'error',
    cancelled: 'neutral'
  }
  return colorMap[status] || 'neutral'
}

const getStatusLabel = (status: string) => {
  const labelMap: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成',
    failed: '失败',
    cancelled: '已取消'
  }
  return labelMap[status] || status
}

// 页面加载
onMounted(() => {
  loadTasks()
})
</script>