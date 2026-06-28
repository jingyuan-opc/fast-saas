<template>
  <div class="credit-package-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">积分包管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的积分包
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 搜索框 -->
          <UInput v-model="searchKeyword" placeholder="搜索积分包名称" size="sm" class="w-48"
            @update:model-value="handleSearch" />

          <!-- 状态筛选 -->
          <USelect v-model="statusFilter" :items="statusOptions" value-key="value" placeholder="全部状态" size="sm"
            class="w-36" @update:model-value="handleFilterChange" />

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>

        <!-- 新增按钮 -->
        <UButton size="sm" icon="lucide:plus" @click="handleCreate">
          新增积分包
        </UButton>
      </div>
    </div>

    <!-- 积分包列表 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">积分包列表</h2>
      </div>

      <UTable :data="creditPackages" :columns="columns" :loading="loading"
        :empty-state="{ icon: 'lucide:list', label: '暂无积分包数据' }" :ui="{
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }" class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        
        <!-- 操作 -->
        <template #action-cell="{ row }">
          <div class="flex gap-2">
            <UButton variant="ghost" size="xs" icon="lucide:edit-2" @click="handleEdit(row)" />
            <UButton variant="ghost" size="xs" :icon="row.original.isActive === 'active' ? 'lucide:eye-off' : 'lucide:eye'"
              @click="handleToggleStatus(row.original)" />
            <UButton variant="ghost" size="xs" color="error" icon="lucide:trash-2" @click="handleDelete(row.original)" />
          </div>
        </template>

        <!-- 支付提供商 -->
        <template #enableProviders-cell="{ row }">
          <div class="flex flex-wrap gap-1">
            <UBadge
              v-for="ep in row.original.enableProviders"
              :key="ep.code"
              size="xs"
              variant="soft"
              >
              {{ getProviderName(ep.code) }}
            </UBadge>
          </div>
        </template>
      </UTable>
    </div>

    <!-- 积分包表单对话框 -->
    <UModal v-model:open="showDialog"
      :title="selectedPackage ? '编辑积分包' : '创建积分包'"
      :ui="{ content: 'max-w-4xl' }"
      >
      <template #body>
        <div class="overflow-auto p-6">
          <AdminCreditPackageFormDialog :package="selectedPackage" @success="handleFormSuccess"
            @cancel="showDialog = false"  />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">

import type { CreditPackage } from '@@/shared/types/billing'
import { ref } from 'vue'
import { formatDate } from '@@/shared/utils/format'
import { getProviderName } from '@@/shared/constants/payment'

// 页面元数据
definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

// 响应式数据
const { $api } = useNuxtApp()
const toast = useToast()

const loading = ref(false)
const searchKeyword = ref('')
const statusFilter = ref<string | null>(null)
const creditPackages = ref<CreditPackage[]>([])

// 对话框状态
const showDialog = ref(false)
const selectedPackage = ref<CreditPackage | null>(null)

// 状态选项
const statusOptions = [
  { label: '全部', value: null },
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
]

// 表格列配置
const columns = [
  { accessorKey: 'id', header: 'ID', size: 80, enableSorting: true },
  { accessorKey: 'name', header: '名称', size: 150, enableSorting: true },
  { accessorKey: 'credits', header: '积分数量', size: 100, enableSorting: true },
  {
    accessorKey: 'price',
    header: '价格',
    size: 120,
    enableSorting: true,
    cell: ({ row }) => {
      return h('div', { class: 'font-medium text-gray-900 dark:text-gray-100' },
        `${row.original.currency} ${row.original.price}`
      )
    }
  },
  {
    accessorKey: 'isActive',
    header: '状态',
    size: 80,
    enableSorting: true,
    cell: ({ row }) => {
      return h('div', { class: 'inline-flex' }, [
        h('span', {
          class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${row.original.isActive === 'active'
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-800'
            }`
        }, row.original.isActive === 'active' ? '启用' : '禁用')
      ])
    }
  },
  {
    id: 'enableProviders',
    header: '支付提供商',
    size: 150,
    enableSorting: false
  },
  {
    accessorKey: 'createdAt',
    header: '创建时间',
    size: 180,
    enableSorting: true,
    cell: ({ row }) => {
      return h('span', { class: 'text-sm text-gray-600 dark:text-gray-400' },
        row.original.createdAt ? formatDate(row.original.createdAt) : '-'
      )
    }
  },
  { id: 'action', header: '操作', enableSorting: false, size: 120 }
]

// 获取积分包列表
const fetchCreditPackages = async () => {
  try {
    loading.value = true

    // 构建查询参数
    const params = new URLSearchParams()
    if (searchKeyword.value) {
      params.append('keyword', searchKeyword.value)
    }
    if (statusFilter.value) {
      params.append('isActive', statusFilter.value)
    }

    // 调用API获取数据
    const data = await $api.get<CreditPackage[]>(`/api/admin/credit-packages/list?${params.toString()}`)
    creditPackages.value = data
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
      } finally {
    loading.value = false
  }
}

// 搜索处理
const handleSearch = () => {
  fetchCreditPackages()
}

// 筛选变化处理
const handleFilterChange = () => {
  fetchCreditPackages()
}

// 刷新处理
const handleRefresh = () => {
  fetchCreditPackages()
}

// 创建处理
const handleCreate = () => {
  selectedPackage.value = null
  showDialog.value = true
}

// 编辑处理
const handleEdit = (row: { original: CreditPackage }) => {
  selectedPackage.value = row.original
  showDialog.value = true
}

// 表单成功处理
const handleFormSuccess = () => {
  showDialog.value = false
  fetchCreditPackages()
}

// 状态切换处理
const handleToggleStatus = async (pkg: CreditPackage) => {
  try {
    const newStatus = pkg.isActive === 'active' ? 'inactive' : 'active'
    await $api.patch(`/api/admin/credit-packages/${pkg.id}/toggle-status`, { status: newStatus })
    toast.add({
      title: `积分包已${newStatus === 'active' ? '启用' : '禁用'}`,
      color: 'success'
    })
    fetchCreditPackages()
  } catch (error: unknown) {
     }
}

// 删除处理
const handleDelete = async (pkg: CreditPackage) => {
  try {
    if (confirm(`确定要删除积分包"${pkg.name}"吗？`)) {
      await $api.delete(`/api/admin/credit-packages/${pkg.id}`)
      toast.add({
        title: '删除积分包成功',
        color: 'success'
      })
      fetchCreditPackages()
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: '删除失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to delete credit package:', error)
  }
}

// 初始化加载数据
onMounted(() => {
  fetchCreditPackages()
})
</script>
