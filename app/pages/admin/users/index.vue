<template>
  <div class="user-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">用户管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的用户信息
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

    <!-- 用户表格 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">用户列表</h2>
      </div>
      
      <UTable
        ref="table"
        :data="users"
        :columns="columns"
        :loading="loading"
        :empty-state="{ icon: 'lucide:users', label: '暂无用户数据' }"
        :ui="{
          table: 'min-w-full divide-y divide-gray-200 dark:divide-gray-700',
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

import type { User } from '~~/server/database/schema/schema'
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
          .user-management .table-responsive {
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
const users = ref<User[]>([])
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
const columns: TableColumn<User>[] = [
  { accessorKey: 'id', header: 'ID', size: 80, enableSorting: true },
  { accessorKey: 'email', header: '邮箱', size: 180, enableSorting: true },
  { accessorKey: 'nickname', header: '昵称', size: 120, enableSorting: true },
  { 
    accessorKey: 'avatar', 
    header: '头像', 
    size: 100, 
    enableSorting: false,
    cell: ({ row }) => {
      if (row.original.avatar) {
        return h('img', {
          src: row.original.avatar,
          class: 'w-8 h-8 rounded-full object-cover',
          alt: 'Avatar'
        })
      }
      return h('span', { class: 'text-gray-400 text-sm' }, '-')
    }
  },

  { accessorKey: 'source', header: '来源', size: 100, enableSorting: true },
  { accessorKey: 'platform', header: '平台', size: 100, enableSorting: true },
  { 
    accessorKey: 'status', 
    header: '状态', 
    size: 100, 
    enableSorting: true,
    cell: ({ row }) => {
       return h('div', { class: 'inline-flex' }, [
        h('span', {
          class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${row.original.status === 'active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
            }`
        }, row.original.status === 'active' ? '启用' : '禁用')
      ])
    }
  },
  { accessorKey: 'loginCount', header: '登录次数', size: 100, enableSorting: true },
  { 
    accessorKey: 'lastLoginAt', 
    header: '最后登录时间', 
    size: 180, 
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-gray-400 text-sm' }, row.getValue('lastLoginAt') ? formatDate(row.getValue('lastLoginAt')) : '-')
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
  }
]

// 方法
const loadUsers = async () => {
  try {
    loading.value = true
    const params = {
      page: currentPage.value,
      limit: pagination.value.pageSize,
      startDate: dateRange.value.start || undefined,
      endDate: dateRange.value.end || undefined
    }

    const response = await $api.get<{ items: User[], pagination: { totalCount: number } }>('/api/admin/users', { query: params })
    users.value = response.items
    pagination.value = {
      ...pagination.value,
      totalCount: response.pagination.totalCount
    }
  } catch (error: unknown) {
    console.error('加载用户列表失败:', error)
    toast.add({
      title: '加载用户列表失败',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const handleFilterChange = () => {
  currentPage.value = 1
  loadUsers()
}

const handleRefresh = () => {
  loadUsers()
}

// 分页处理函数
const handlePageChange = (page: number) => {
  currentPage.value = page
  loadUsers()
}

const handleItemsPerPageChange = (itemsPerPage: number) => {
  pagination.value.pageSize = itemsPerPage
  currentPage.value = 1
  loadUsers()
}

// 页面加载
onMounted(() => {
  loadUsers()
})
</script>