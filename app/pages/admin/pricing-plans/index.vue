<template>
  <div class="pricing-plan-management">
    <!-- 页面标题 -->
    <div class="mb-6">
      <p class="text-gray-600 dark:text-gray-400">
        管理系统中的定价计划
      </p>
    </div>

    <!-- 操作栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
      <div class="flex flex-wrap gap-4 items-center justify-between">
        <!-- 搜索和筛选 -->
        <div class="flex flex-wrap gap-3 items-center flex-1">
          <!-- 搜索框 -->
          <UInput v-model="searchKeyword" placeholder="搜索定价计划名称" size="sm" class="w-48"
            @update:model-value="handleSearch" />

          <!-- 状态筛选 -->
          <USelect v-model="statusFilter" :items="statusOptions" value-key="value" placeholder="全部状态" size="sm"
            class="w-36" @update:model-value="handleFilterChange" />

          <!-- 刷新按钮 -->
          <UButton variant="ghost" size="sm" icon="lucide:refresh-cw" @click="handleRefresh" />
        </div>

        <!-- 新增按钮 -->
        <UButton size="sm" icon="lucide:plus" @click="openPlanDialog()">
          新增定价计划
        </UButton>
      </div>
    </div>

    <!-- 定价计划表单对话框 -->
    <UModal v-model:open="isDialogOpen" title="定价计划"  :ui="{ content: 'max-w-5xl' }"
      :close-on-esc="true" :close-on-click-outside="true">

      <template #body>
        <div class="overflow-auto p-6">
          <UForm :state="formData" :schema="formSchema" :field-wrapper="false" @submit="handleSubmit">
            <!-- 基本信息 -->
            <div class="space-y-6">
              <!-- 名称 -->
              <div>
                <UFormField label="名称" name="name" required>
                  <UInput v-model="formData.name" placeholder="输入定价计划名称" />
                  <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    定价计划的显示名称，将在用户界面中展示
                  </p>
                </UFormField>
              </div>

              <!-- 描述 -->
              <div>
                <UFormField label="描述" name="description">
                  <UTextarea v-model="formData.description" placeholder="输入定价计划描述" :rows="3" />
                  <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    定价计划的详细描述，帮助用户了解计划内容
                  </p>
                </UFormField>
              </div>

              <!-- 价格信息 -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <!-- 价格 -->
                <div>
                  <UFormField label="价格" name="price" required>
                    <UInput v-model="formData.price" placeholder="输入价格"  type="number" min="1" step="0.01"/>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      定价计划的价格，支持小数点后两位
                    </p>
                  </UFormField>
                </div>

                <!-- 货币 -->
                <div>
                  <UFormField label="货币" name="currency" required>
                    <USelect v-model="formData.currency" :items="currencyOptions" value-key="value"
                      placeholder="选择货币" />
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      定价计划使用的货币类型
                    </p>
                  </UFormField>
                </div>

                <!-- 计费周期 -->
                <div>
                  <UFormField label="计费周期" name="interval" required>
                    <USelect v-model="formData.interval" :items="intervalOptions" value-key="value"
                      placeholder="选择计费周期" />
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      定价计划的计费周期，月付或年付
                    </p>
                  </UFormField>
                </div>
              </div>

              <!-- 包含积分 -->
              <div>
                <UFormField label="包含积分" name="creditsIncluded" required>
                  <UInput v-model="formData.creditsIncluded" placeholder="输入包含的积分数量" type="number" min="0" />
                  <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    该定价计划包含的AI生成积分数量
                  </p>
                </UFormField>
              </div>

              <!-- 功能特性 -->
              <div>
                <UFormField label="功能特性" name="features">
                  <UTextarea v-model="featuresText" placeholder="输入功能特性，每行一个" :rows="5" />
                  <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    每行输入一个功能特性，保存后将自动转换为数组
                  </p>
                </UFormField>
              </div>

              <!-- 支付提供商 -->
              <div>
                <UFormField label="支付提供商" required>
                  <div class="space-y-3">
                    <div v-for="provider in allProviders" :key="provider.code" class="flex items-start gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <UCheckbox
                        :model-value="isProviderEnabled(provider.code)"
                        @update:model-value="(value) => toggleProvider(provider.code, value)"
                        />
                      <div class="flex-1">
                        <div class="flex items-center gap-2">
                          <span class="font-medium">{{ provider.nameZh }}</span>
                          <UBadge v-if="provider.needProductId" size="xs" variant="soft">需要产品ID</UBadge>
                        </div>
                        <p v-if="provider.needProductId && isProviderEnabled(provider.code)" class="mt-2">
                          <UInput
                            :model-value="getProviderProductId(provider.code)"
                            @update:model-value="(value) => updateProviderProductId(provider.code, value)"
                            placeholder="输入产品ID"
                            size="sm"
                            />
                        </p>
                      </div>
                    </div>
                  </div>
                  <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    选择该定价计划支持的支付服务提供商
                  </p>
                </UFormField>
              </div>

              <!-- 排序和状态 -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- 排序 -->
                <div>
                  <UFormField label="排序" name="sortOrder" required>
                    <UInput v-model="formData.sortOrder" placeholder="输入排序值" type="number" min="0" />
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      数值越小，排序越靠前
                    </p>
                  </UFormField>
                </div>

                <!-- 状态 -->
                <div>
                  <UFormField label="状态" name="isActive" required>
                    <USelect v-model="formData.isActive" :items="statusOptions.filter(opt => opt.value !== null)"
                      value-key="value" placeholder="选择状态" />
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      启用状态将使该定价计划对用户可见和可选
                    </p>
                  </UFormField>
                </div>
              </div>
            </div>

            <!-- 提交按钮 -->
            <div class="mt-8 flex gap-3">
              <UButton type="submit" :loading="submitting" icon="lucide:check">
                保存
              </UButton>
              <UButton variant="ghost" icon="lucide:x" @click="closePlanDialog">
                取消
              </UButton>
            </div>
          </UForm>
        </div>
      </template>
    </UModal>

    <!-- 定价计划列表 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      <!-- 表格头部 -->
      <div class="p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 class="text-lg font-semibold">定价计划列表</h2>
      </div>

      <UTable :data="pricingPlans" :columns="tableColumns" :loading="loading"
        :empty-state="{ icon: 'lucide:list', label: '暂无定价计划数据' }" :ui="{
          thead: 'bg-gray-50 dark:bg-gray-800',
          th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider',
          tr: 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors',
          td: 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100'
        }" class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <!-- 描述 -->
        <template #description-cell="{ row }">
          <div class="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
            {{ row.original.description || '-' }}
          </div>
        </template>

        <!-- 价格 -->
        <template #price-cell="{ row }">
          <div class="font-medium text-gray-900 dark:text-gray-100">
            {{ row.original.currency }} {{ row.original.price }}/{{ row.original.interval }}
          </div>
        </template>

        <!-- 状态 -->
        <template #isActive-cell="{ row }">
          <UBadge :color="row.original.isActive === 'active' ? 'primary' : 'warning'" variant="outline" size="sm">
            {{ row.original.isActive === 'active' ? '启用' : '禁用' }}
          </UBadge>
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

        <!-- 创建时间 -->
        <template #createdAt-cell="{ row }">
          <div class="text-sm text-gray-600 dark:text-gray-400">
            {{ row.original.createdAt ? formatDate(row.original.createdAt) : '-' }}
          </div>
        </template>

        <!-- 操作 -->
        <template #action-cell="{ row }">
          <div class="flex gap-2">
            <!-- 编辑按钮 -->
            <UButton variant="ghost" size="2xs" icon="lucide:edit-2" @click="handleEdit(row)" />

            <!-- 状态切换按钮 -->
            <UButton variant="ghost" size="2xs"
              :icon="row.original.isActive === 'active' ? 'lucide:eye-off' : 'lucide:eye'"
              @click="handleToggleStatus(row.original)" />

            <!-- 删除按钮 -->
            <UButton variant="ghost" size="2xs" color="error" icon="lucide:trash-2"
              @click="handleDelete(row.original)" />
          </div>
        </template>
      </UTable>
    </div>
  </div>
</template>

<script setup lang="ts">

import type { PricingPlan } from '@@/shared/types/billing'
import type { CreatePricingPlanData, EnableProvider } from '@@/shared/types/admin'
import { ALL_PAYMENT_PROVIDERS, getProviderName } from '@@/shared/constants/payment'

import { ref, watch } from 'vue'
import { formatDate } from '@@/shared/utils/format'
import { z } from 'zod'

// 所有可用的支付提供商 (使用共享常量)
const allProviders = ALL_PAYMENT_PROVIDERS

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
const pricingPlans = ref<PricingPlan[]>([])

// 对话框相关
const isDialogOpen = ref(false)
const isEditMode = ref(false)
const submitting = ref(false)
const currentPlanId = ref<string | null>(null)

// 功能特性文本
const featuresText = ref('')

// 表单数据
const formData = ref<CreatePricingPlanData>({
  name: '',
  description: '',
  price: 5,
  currency: 'USD',
  interval: 'monthly',
  features: [],
  creditsIncluded: 100,
  isActive: 'active',
  sortOrder: 1,
  enableProviders: [  { code: 'creem', productId: '' }] as EnableProvider[]
})

// 表单验证规则
const formSchema = z.object({
  name: z.string().min(1, '名称不能为空'),
  description: z.string().optional(),
 price: z.number().min(0, '价格不能小于0'),
  currency: z.string().min(1, '货币不能为空'),
  interval: z.string().min(1, '计费周期不能为空'),
  features: z.array(z.any()).optional(),
  creditsIncluded: z.number().min(0, '包含积分不能小于0'),
  isActive: z.enum(['active', 'inactive']),
  sortOrder: z.number().min(0, '排序值不能小于0'),
  enableProviders: z.array(z.object({
    code: z.string(),
    productId: z.string()
  })).min(1, '至少选择一个支付提供商')
})

// 状态选项
const statusOptions = [
  { label: '全部', value: null },
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
]

// 货币选项
const currencyOptions = [
  { label: 'USD', value: 'USD' },
  { label: 'CNY', value: 'CNY' }
]

// 计费周期选项
const intervalOptions = [
  { label: '月付', value: 'monthly' },
  { label: '年付', value: 'yearly' }
]

// 判断支付提供商是否已启用
const isProviderEnabled = (code: string): boolean => {
  return formData.value.enableProviders.some(p => p.code === code)
}

// 切换支付提供商启用状态
const toggleProvider = (code: string, enabled: boolean) => {
  const provider = allProviders.find(p => p.code === code)
  if (!provider) return

  if (enabled) {
    // 添加提供商
    formData.value.enableProviders.push({
      code,
      productId: provider.needProductId ? '' : code
    })
  } else {
    // 移除提供商
    const index = formData.value.enableProviders.findIndex(p => p.code === code)
    if (index > -1) {
      formData.value.enableProviders.splice(index, 1)
    }
  }
}

// 获取支付提供商的产品ID
const getProviderProductId = (code: string): string => {
  const provider = formData.value.enableProviders.find(p => p.code === code)
  return provider?.productId || ''
}

// 更新支付提供商的产品ID
const updateProviderProductId = (code: string, productId: string) => {
  const provider = formData.value.enableProviders.find(p => p.code === code)
  if (provider) {
    provider.productId = productId
  }
}

// 表格列配置
const tableColumns = [
  { accessorKey: 'id', header: 'ID', size: 80, enableSorting: true },
  { accessorKey: 'name', header: '名称', size: 150, enableSorting: true },
  { accessorKey: 'price', header: '价格', size: 120, enableSorting: true },
  { accessorKey: 'creditsIncluded', header: '包含积分', size: 100, enableSorting: true },
  { accessorKey: 'isActive', header: '状态', size: 80, enableSorting: true },
  { id: 'enableProviders', header: '支付提供商', size: 150, enableSorting: false },
  { accessorKey: 'createdAt', header: '创建时间', size: 180, enableSorting: true ,

  cell: ({ row }) => {
      return h('span', { class: 'text-sm text-gray-600 dark:text-gray-400' },
        row.original.createdAt ? formatDate(row.original.createdAt) : '-'
      )
    }
  },
  { id: 'action', accessorKey: '操作', size: 120, enableSorting: false }
]

// 监听功能特性变化
watch(
  () => formData.value.features,
  (newFeatures) => {
    if (newFeatures && Array.isArray(newFeatures)) {
      featuresText.value = newFeatures.join('\n')
    }
  },
  { immediate: true }
)

// 监听功能特性文本变化
watch(
  featuresText,
  (newText) => {
    formData.value.features = newText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
  }
)

// 获取定价计划列表
const fetchPricingPlans = async () => {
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
    const data = await $api.get(`/api/admin/pricing-plans/list?${params.toString()}`)
    pricingPlans.value = data
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: '获取定价计划列表失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to fetch pricing plans:', error)
  } finally {
    loading.value = false
  }
}

// 搜索处理
const handleSearch = () => {
  fetchPricingPlans()
}

// 筛选变化处理
const handleFilterChange = () => {
  fetchPricingPlans()
}

// 刷新处理
const handleRefresh = () => {
  fetchPricingPlans()
}

// 打开对话框
const openPlanDialog = (plan?: PricingPlan) => {
  if (plan) {
    // 编辑模式
    isEditMode.value = true
    currentPlanId.value = plan.id.toString()
    formData.value = {
      name: plan.name || '',
      description: plan.description || '',
      price: parseFloat(plan.price || '1'),
      currency: plan.currency || 'USD',
      interval: plan.interval || 'monthly',
      features: plan.features || [],
      creditsIncluded: plan.creditsIncluded || 0,
      isActive: plan.isActive || 'active',
      sortOrder: plan.sortOrder || 0,
      enableProviders: (plan.enableProviders || []) as EnableProvider[]
    }
  } else {
    // 新增模式
    isEditMode.value = false
    currentPlanId.value = null
 
  }
  isDialogOpen.value = true
}

// 关闭对话框
const closePlanDialog = () => {
  isDialogOpen.value = false
  currentPlanId.value = null
  formData.value = {
    name: '',
    description: '',
    price: '0',
    currency: 'USD',
    interval: 'monthly',
    features: [],
    creditsIncluded: 0,
    isActive: 'active',
    sortOrder: 0,
    enableProviders: []
  }
  featuresText.value = ''
}

// 编辑处理
const handleEdit = (row: { original: PricingPlan }) => {
  openPlanDialog(row.original)
}

// 表单提交处理
const handleSubmit = async () => {
  try {
    submitting.value = true

    // 验证：确保creem和stripe有productId
    for (const ep of formData.value.enableProviders) {
      const provider = allProviders.find(p => p.code === ep.code)
      if (provider?.needProductId && !ep.productId) {
        toast.add({
          title: '验证失败',
          description: `${provider.nameZh} 的产品ID不能为空`,
          color: 'error'
        })
        return
      }
    }

    if (isEditMode.value && currentPlanId.value) {
      // 更新定价计划
      await $api.put(`/api/admin/pricing-plans/${currentPlanId.value}`, formData.value)
      toast.add({
        title: '更新定价计划成功',
        color: 'success'
      })
    } else {
      // 创建定价计划
      await $api.post('/api/admin/pricing-plans/new', formData.value)
      toast.add({
        title: '创建定价计划成功',
        color: 'success'
      })
    }

    // 关闭对话框并刷新数据
    closePlanDialog()
    fetchPricingPlans()
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: isEditMode.value ? '更新失败' : '创建失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to save pricing plan:', error)
  } finally {
    submitting.value = false
  }
}

// 状态切换处理
const handleToggleStatus = async (plan: PricingPlan) => {
  try {
    const newStatus = plan.isActive === 'active' ? 'inactive' : 'active'
    await $api.patch(`/api/admin/pricing-plans/${plan.id}/toggle-status`, { status: newStatus })
    toast.add({
      title: `定价计划已${newStatus === 'active' ? '启用' : '禁用'}`,
      color: 'success'
    })
    fetchPricingPlans()
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: '操作失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to toggle pricing plan status:', error)
  }
}

// 删除处理
const handleDelete = async (plan: PricingPlan) => {
  try {
    if (confirm(`确定要删除定价计划"${plan.name}"吗？`)) {
      await $api.delete(`/api/admin/pricing-plans/${plan.id}`)
      toast.add({
        title: '删除定价计划成功',
        color: 'success'
      })
      fetchPricingPlans()
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: '删除失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to delete pricing plan:', error)
  }
}

onMounted(() => {
// 初始化加载数据
fetchPricingPlans()
})

</script>