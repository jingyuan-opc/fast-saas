<template>
  <div class="payment-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">支付管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的支付记录
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 创建日期范围选择 -->
          <div class="flex gap-2">
            <UInput v-model="dateRange.start" type="date" placeholder="开始日期" size="sm" class="w-40"
              @update:model-value="handleFilterChange" />
            <span class="text-gray-500 self-center">至</span>
            <UInput v-model="dateRange.end" type="date" placeholder="结束日期" size="sm" class="w-40"
              @update:model-value="handleFilterChange" />
          </div>

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>
      </div>
    </div>

    <!-- 支付表格 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">支付记录</h2>
      </div>

      <UTable ref="table" :data="payments" :columns="columns" :loading="loading"
        :empty-state="{ icon: 'lucide:receipt', label: '暂无支付数据' }" :ui="{
          table: 'min-w-full divide-y divide-gray-200 dark:divide-gray-700',
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }">
        <template #status-cell="{ row }">
          <UBadge :color="getStatusColor(row.original.status)" variant="outline" size="sm">
            {{ row.original.status }}
          </UBadge>
        </template>
      </UTable>

      <!-- 分页组件 -->
      <div class="flex justify-end border-t border-gray-200 dark:border-gray-700 pt-4 px-4">
        <UPagination v-model:page="currentPage" v-model:items-per-page="pagination.pageSize"
          :total="pagination.totalCount" @update:page="handlePageChange"
          @update:items-per-page="handleItemsPerPageChange" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

import type { Payment } from '~~/server/database/schema/schema'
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
          .payment-management .table-responsive {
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
const payments = ref<Payment[]>([])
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
const columns: TableColumn<Payment>[] = [
  { accessorKey: 'id', header: 'ID', size: 80, enableSorting: true },
  { accessorKey: 'userId', header: '用户ID', size: 120, enableSorting: true },
  { accessorKey: 'productId', header: '产品ID', size: 120, enableSorting: true },
  {
    accessorKey: 'productType',
    header: '产品类型',
    size: 120,
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', {
        class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium`
      }, row.original.productType === 'subscription' ? '订阅' : '积分包')
    }
  },
  {
    accessorKey: 'amount',
    header: '金额',
    size: 100,
    enableSorting: true,
    cell: ({ row }) => {
      return `${row.original.currency} ${row.original.amount}`
    }
  },
  {
    accessorKey: 'status',
    header: '状态',
    size: 120,
    enableSorting: true,
    cell: ({ row }) => {
      const statusColorMap: Record<string, string> = {
        pending: 'warning',
        succeeded: 'success',
        failed: 'error',
        canceled: 'neutral',
        refunded: 'info'
      }
      const color = statusColorMap[row.original.status] || 'neutral'
      return h('span', {
        class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-color-${color}`
      }, row.original.status)
    }
  },
  { accessorKey: 'provider', header: '支付提供商', size: 120, enableSorting: true },
  { accessorKey: 'providerId', header: '交易ID', size: 180, enableSorting: true },
  {
    accessorKey: 'note',
    header: '备注',
    size: 150,
    enableSorting: false,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, row.original.note || '-')
    }
  },
  {
    accessorKey: 'createdAt',
    header: '创建时间',
    size: 180,
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, formatDate(row.getValue('createdAt')))
    }
  },

]

// Get status color for badge
const getStatusColor = (status: string) => {
  switch (status) {
    case 'succeeded':
      return 'primary'
    case 'pending':
      return 'warning'
    case 'failed':
      return 'error'
    case 'canceled':
      return 'neutral'
    case 'refunded':
      return 'neutral'
    default:
      return 'neutral'
  }
}

// 方法
const loadPayments = async () => {
  try {
    loading.value = true
    const params = {
      page: currentPage.value,
      limit: pagination.value.pageSize,
      startDate: dateRange.value.start || undefined,
      endDate: dateRange.value.end || undefined
    }

    const response = await $api.get<{ items: Payment[], pagination: { totalCount: number } }>('/api/admin/payments', { query: params })
    payments.value = response.items
    pagination.value = {
      ...pagination.value,
      totalCount: response.pagination.totalCount
    }
  } catch (error: unknown) {
    console.error('加载支付记录失败:', error)
    toast.add({
      title: '加载支付记录失败',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const handleFilterChange = () => {
  currentPage.value = 1
  loadPayments()
}

const handleRefresh = () => {
  loadPayments()
}

// 分页处理函数
const handlePageChange = (page: number) => {
  currentPage.value = page
  loadPayments()
}

const handleItemsPerPageChange = (itemsPerPage: number) => {
  pagination.value.pageSize = itemsPerPage
  currentPage.value = 1
  loadPayments()
}

// 页面加载
onMounted(() => {
  loadPayments()
})
</script>