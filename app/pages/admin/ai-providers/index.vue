<template>
  <div class="ai-provider-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <h1 class="text-2xl font-bold text-gray-900 dark:text-white">AI供应商配置管理</h1>
      <p class="text-gray-600 dark:text-gray-400">
        知识库连接服务， API 配置
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 搜索框 -->
          <UInput v-model="searchKeyword" placeholder="搜索供应商名称" size="sm" class="w-48"
            @update:model-value="handleSearch" />

          <!-- 状态筛选 -->
          <USelectMenu v-model="statusFilter" :items="statusOptions" value-key="value" placeholder="全部状态" size="sm"
            class="w-36" @update:model-value="handleFilterChange" />

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>

        <!-- 初始化按钮 -->
       <!-- <UButton size="sm" icon="lucide:database" @click="handleInitProviders" :loading="initLoading">
          初始化默认供应商
        </UButton> -->

        <!-- 新增按钮 -->
        <UButton size="sm" icon="lucide:plus" @click="handleCreate">
          新增供应商配置
        </UButton>
      </div>
    </div>

    <!-- 供应商列表 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">供应商列表</h2>
      </div>

      <UTable :data="providers" :columns="columns" :loading="loading"
        :empty-state="{ icon: 'lucide:server', label: '暂无供应商配置数据' }" :ui="{
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }" class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">

        <!-- 供应商 -->
        <template #provider-cell="{ row }">
          <UBadge variant="soft" size="xs">
            {{ getProviderLabel(row.original.provider) }}
          </UBadge>
        </template>

        <!-- 模型数量 -->
        <template #models-cell="{ row }">
          <span class="text-gray-600 dark:text-gray-400">
            {{ row.original.models?.length || 0 }} 个模型
          </span>
        </template>


        <!-- 稡型状态 -->
        <template #status-cell="{ row }">
          <span :class="[
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
            row.original.status === 'active'
              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
              : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
          ]">
            {{ row.original.status === 'active' ? '启用' : '禁用' }}
          </span>
        </template>

        <!-- 创建时间 -->
        <template #createdAt-cell="{ row }">
          <span class="text-sm text-gray-600 dark:text-gray-400">
            {{ row.original.createdAt ? formatDate(row.original.createdAt) : '-' }}
          </span>
        </template>

        <!-- 操作 -->
        <template #action-cell="{ row }">
          <div class="flex gap-2">
            <UButton variant="ghost" size="xs" icon="lucide:edit-2" @click="handleEdit(row)" />
            <UButton variant="ghost" size="xs"
              :icon="row.original.status === 'active' ? 'lucide:eye-off' : 'lucide:eye'"
              @click="handleToggleStatus(row.original)" />
            <UButton variant="ghost" size="xs" color="error" icon="lucide:trash-2"
              @click="handleDelete(row.original)" />
          </div>
        </template>
      </UTable>
    </div>

    <!-- 供应商表单对话框 -->
    <UModal v-model:open="showDialog" :title="selectedProvider ? '编辑供应商配置' : '创建供应商配置'"
      :ui="{ content: 'max-w-2xl' }">
      <template #body>
        <div class="overflow-auto p-6">
          <AdminAiProviderFormDialog :model="selectedProvider" @success="handleFormSuccess"
            @cancel="showDialog = false" />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, h } from 'vue'
import { formatDate } from '@@/shared/utils/format'
import {
  AI_PROVIDER_OPTIONS,
  type AiProviderInfo,
  type AiProviderType
} from '@@/shared/types/ai-provider'

// 页面元数据
definePageMeta({
  layout: 'admin',
  middleware: 'auth'
})

// 匊应式数据
const { $api } = useNuxtApp()
const toast = useToast()

const loading = ref(false)
const searchKeyword = ref('')
const statusFilter = ref<string | null>(null)
const providers = ref<AiProviderInfo[]>([])

// 对话框状态
const showDialog = ref(false)
const selectedProvider = ref<AiProviderInfo | null>(null)
const initLoading = ref(false)
// 稡型状态选项
const statusOptions = [
  { label: '全部', value: null },
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
]
// 获取供应商标签
const getProviderLabel = (provider: AiProviderType) => {
  return AI_PROVIDER_OPTIONS.find(p => p.value === provider)?.label || provider
}
// 表格列配置
const columns = [
  { accessorKey: 'id', header: 'ID', size: 60, enableSorting: true },
  { accessorKey: 'provider', header: '供应商', size: 100, enableSorting: true },
  { accessorKey: 'displayName', header: '显示名称', size: 150, enableSorting: true },
  { accessorKey: 'models', header: '模型数量', size: 80 },
  { accessorKey: 'modelsList', header: '模型列表', size: 200 },
  { accessorKey: 'status', header: '状态', size: 80, enableSorting: true },
  {
    accessorKey: 'createdAt',
    header: '创建时间',
    size: 150,
    enableSorting: true
  },
  { id: 'action', header: '操作', enableSorting: false, size: 140 }
]
// 获取供应商列表
const fetchProviders = async () => {
  try {
    loading.value = true
    const params = new URLSearchParams()
    if (searchKeyword.value) {
      params.append('keyword', searchKeyword.value)
    }
    if (statusFilter.value) {
      params.append('status', statusFilter.value)
    }
    const data = await $api.get<AiProviderInfo[]>(`/api/admin/ai-providers?${params.toString()}`)
    providers.value = data
  } finally {
    loading.value = false
  }
}
// 搜索处理
const handleSearch = () => {
  fetchProviders()
}
// 筛选变化处理
const handleFilterChange = () => {
  fetchProviders()
}
// 刷新处理
const handleRefresh = () => {
  fetchProviders()
}
// 初始化默认供应商
const handleInitProviders = async () => {
  try {
    initLoading.value = true
    await $api.post('/api/admin/ai-providers/init')
    toast.add({ title: '初始化成功', color: 'success' })
    fetchProviders()
  } catch (error: unknown) {
    // 错误由 $api 统一处理
  } finally {
    initLoading.value = false
  }
}
// 创建处理
const handleCreate = () => {
  selectedProvider.value = null
  showDialog.value = true
}
// 编辑处理
const handleEdit = (row: { original: AiProviderInfo }) => {
  selectedProvider.value = row.original
  showDialog.value = true
}
// 表单成功处理
const handleFormSuccess = () => {
  showDialog.value = false
  fetchProviders()
}
// 状态切换处理
const handleToggleStatus = async (provider: AiProviderInfo) => {
  try {
    const newStatus = provider.status === 'active' ? 'inactive' : 'active'
    await $api.patch(`/api/admin/ai-providers/${provider.id}/toggle-status`, { status: newStatus })
    toast.add({
      title: `供应商已${newStatus === 'active' ? '启用' : '禁用'}`,
      color: 'success'
    })
    fetchProviders()
  } catch (error: unknown) {
    // 让 $api 统一处理错误
  }
}
// 删除处理
const handleDelete = async (provider: AiProviderInfo) => {
  try {
    if (confirm(`确定要删除供应商"${provider.displayName}"吗？`)) {
      await $api.delete(`/api/admin/ai-providers/${provider.id}`)
      toast.add({
        title: '删除成功',
        color: 'success'
      })
      fetchProviders()
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: '删除失败',
      description: errorMessage,
      color: 'error'
    })
  }
}
// 初始化加载数据
onMounted(() => {
  fetchProviders()
})
</script>
