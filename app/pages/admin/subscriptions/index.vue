<template>
  <div class="subscription-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">订阅管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的订阅信息
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 创建日期范围选择 -->
          <div class="flex gap-2">
            <UInput
              v-model="dateRange.start"
              type="date"
              placeholder="开始日期"
              size="sm"
              class="w-40"
              @update:model-value="handleFilterChange"
            />
            <span class="text-gray-500 self-center">至</span>
            <UInput
              v-model="dateRange.end"
              type="date"
              placeholder="结束日期"
              size="sm"
              class="w-40"
              @update:model-value="handleFilterChange"
            />
          </div>

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>
      </div>
    </div>

    <!-- 订阅表格 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">订阅列表</h2>
      </div>
      
      <UTable
        ref="table"

        :data="subscriptions"
        :columns="columns"
        :loading="loading"
        :empty-state="{ icon: 'lucide:credit-card', label: '暂无订阅数据' }"
        :ui="{
          base:'big-table',
          table: 'divide-y divide-gray-200 dark:divide-gray-700',
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }" />
      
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
  </div>
</template>

<script setup lang="ts">

import type { Subscription } from '~~/server/database/schema/schema'
import { useTemplateRef } from 'vue'
import { h } from 'vue'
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
          .subscription-management .table-responsive {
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
const subscriptions = ref<Subscription[]>([])
const pagination = ref({
  pageIndex: 0,
  pageSize: 10,
  totalCount: 0
})

// 当前页码（从1开始）
const currentPage = ref(1)

const table = useTemplateRef('table')

// 筛选条件
const dateRange = ref({
  start: '',
  end: ''
})

// 表格列配置
const columns: TableColumn<Subscription>[] = [
  { accessorKey: 'userId', header: '用户ID', size: 180, enableSorting: true },
  { accessorKey: 'planId', header: '计划ID', size: 180, enableSorting: true },
  { 
    accessorKey: 'status', 
    header: '状态', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => {
      const statusMap: Record<string, { label: string; color: string }> = {
        active: { label: '活跃', color: 'success' },
        canceled: { label: '已取消', color: 'neutral' },
        past_due: { label: '逾期', color: 'warning' },
        unpaid: { label: '未支付', color: 'error' }
      }
      const statusInfo = statusMap[row.original.status] || { label: row.original.status, color: 'neutral' }
      return h('span', { 
        class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium`
      }, statusInfo.label)
    }
  },
  { 
    accessorKey: 'currentPeriodStart', 
    header: '周期开始', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, formatDate(row.getValue('currentPeriodStart')))
    }
  },
  { 
    accessorKey: 'currentPeriodEnd', 
    header: '周期结束', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, formatDate(row.getValue('currentPeriodEnd')))
    }
  },

  { 
    accessorKey: 'canceledAt', 
    header: '取消时间', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, row.getValue('canceledAt') ? formatDate(row.getValue('canceledAt')) : '-')
    }
  },
  { accessorKey: 'provider', header: '支付提供商', size: 120, enableSorting: true },
  { accessorKey: 'subscriptionId', header: '订阅ID', size: 250, enableSorting: true },
  { 
    accessorKey: 'createdAt', 
    header: '创建时间', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, formatDate(row.getValue('createdAt')))
    }
  },
  { 
    accessorKey: 'updatedAt', 
    header: '更新时间', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, formatDate(row.getValue('updatedAt')))
    }
  }
]

// 方法
const loadSubscriptions = async () => {
  try {
    loading.value = true
    const params = {
      page: currentPage.value,
      limit: pagination.value.pageSize,
      startDate: dateRange.value.start || undefined,
      endDate: dateRange.value.end || undefined
    }

    const response = await $api.get<{ items: Subscription[], pagination: { totalCount: number } }>('/api/admin/subscriptions', { query: params })
    subscriptions.value = response.items
    pagination.value = {
      ...pagination.value,
      totalCount: response.pagination.totalCount
    }
  } catch (error: unknown) {
    console.error('加载订阅列表失败:', error)
    toast.add({
      title: '加载订阅列表失败',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const handleFilterChange = () => {
  currentPage.value = 1
  loadSubscriptions()
}

const handleRefresh = () => {
  loadSubscriptions()
}

// 分页处理函数
const handlePageChange = (page: number) => {
  currentPage.value = page
  loadSubscriptions()
}

const handleItemsPerPageChange = (itemsPerPage: number) => {
  pagination.value.pageSize = itemsPerPage
  currentPage.value = 1
  loadSubscriptions()
}

// 页面加载
onMounted(() => {
  loadSubscriptions()
})
</script>

