<template>
  <div class="p-6">
    <UForm :state="formData" :schema="formSchema" :field-wrapper="false" @submit="handleSubmit">
      <!-- 基本信息 -->
      <div class="space-y-6">
        <!-- 名称 -->
        <div>
          <UFormField name="name" label="名称" required>
            <UInput
              v-model="formData.name"
              placeholder="输入积分包名称"
              />
            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
              积分包的显示名称，将在用户界面中展示
            </p>
          </UFormField>
        </div>

        <!-- 积分数量 -->
        <div>
          <UFormField name="credits" label="积分数量" required>
            <UInput
              v-model="formData.credits"
              placeholder="输入积分数量"
              type="number"
              min="1"
              />
            <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
              该积分包包含的AI生成积分数量
            </p>
          </UFormField>
        </div>

        <!-- 价格信息 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- 价格 -->
          <div>
            <UFormField name="price" label="价格" required>
              <UInput
                v-model="formData.price"
                placeholder="输入价格"
                type="number"
                step="0.01"
                min="1"
                />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                积分包的价格，支持小数点后两位
              </p>
            </UFormField>
          </div>

          <!-- 货币 -->
          <div>
            <UFormField name="currency" label="货币" required>
              <USelect
                v-model="formData.currency"
                :items="currencyOptions"
                value-key="value"
                placeholder="选择货币"
                />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                积分包使用的货币类型
              </p>
            </UFormField>
          </div>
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
              选择该积分包支持的支付服务提供商
            </p>
          </UFormField>
        </div>

        <!-- 排序和状态 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <!-- 排序 -->
          <div>
            <UFormField name="sortOrder" label="排序" required>
              <UInput
                v-model="formData.sortOrder"
                placeholder="输入排序值"
                type="number"
                min="0"
                />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                数值越小，排序越靠前
              </p>
            </UFormField>
          </div>

          <!-- 状态 -->
          <div>
            <UFormField name="isActive" label="状态" required>
              <USelect
                v-model="formData.isActive"
                :items="statusOptions"
                value-key="value"
                placeholder="选择状态"
                />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
                启用状态将使该积分包对用户可见和可选
              </p>
            </UFormField>
          </div>
        </div>
      </div>

      <!-- 提交按钮 -->
      <div class="mt-8 flex gap-3 justify-end">
        <UButton
          variant="outline"
          @click="handleCancel"
        >
          取消
        </UButton>
        <UButton
          type="submit"
          :loading="submitting"
          icon="lucide:check"
        >
          {{ isEdit ? '更新' : '保存' }}
        </UButton>
      </div>
    </UForm>
  </div>
</template>

<script setup lang="ts">

import { ref, computed, watch } from 'vue'
import { z } from 'zod'
import type { CreditPackage } from '@@/shared/types/billing'
import type { EnableProvider } from '@@/shared/types/admin'
import { ALL_PAYMENT_PROVIDERS } from '@@/shared/constants/payment'

// 定义属性
const props = defineProps<{
  package?: CreditPackage
}>()

// 定义事件
const emit = defineEmits<{
  'success': []
  'cancel': []
}>()

// 所有可用的支付提供商 (使用共享常量)
const allProviders = ALL_PAYMENT_PROVIDERS

// 响应式数据
const { $api } = useNuxtApp()
const toast = useToast()
const submitting = ref(false)

// 判断是编辑还是新增模式
const isEdit = computed(() => !!props.package)

// 表单数据
const formData = ref({
  name: '',
  credits: 10,
  price: 5,
  currency: 'USD',
  isActive: 'active',
  sortOrder: 99,
  enableProviders: [  { code: 'creem', productId: '' }] as EnableProvider[]
})

// 表单验证规则
const formSchema = z.object({
  name: z.string().min(1, '名称不能为空'),
  credits: z.number().min(1, '积分数量不能小于1'),
  price: z.number().min(0, '价格不能小于0'),
  currency: z.string().min(1, '货币不能为空'),
  isActive: z.enum(['active', 'inactive']),
  sortOrder: z.number().min(0, '排序值不能小于0'),
  enableProviders: z.array(z.object({
    code: z.string(),
    productId: z.string()
  })).min(1, '至少选择一个支付提供商')
})

// 选项配置
const currencyOptions = [
  { label: 'USD', value: 'USD' },
  { label: 'CNY', value: 'CNY' }
]

const statusOptions = [
  { label: '启用', value: 'active' },
  { label: '禁用', value: 'inactive' }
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

// 初始化表单数据
const initFormData = () => {
  if (props.package) {
    // 编辑模式
    const pkg = props.package
    formData.value = {
      name: pkg.name || '',
      credits: pkg.credits || 0,
      price: parseFloat(pkg.price || '0'),
      currency: pkg.currency || 'USD',
      isActive: pkg.isActive || 'active',
      sortOrder: pkg.sortOrder || 0,
      enableProviders: (pkg.enableProviders || []) as EnableProvider[]
    }
  } 
}

// 处理表单提交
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

    // 准备提交数据
    const submitData = {
      ...formData.value,
      price: formData.value.price.toString()
    }

    let response
    if (isEdit.value) {
      // 编辑模式
      response = await $api.put(`/api/admin/credit-packages/${props.package?.id}`, submitData)
    } else {
      // 新增模式
      response = await $api.post('/api/admin/credit-packages/new', submitData)
    }

    toast.add({
      title: isEdit.value ? '积分包更新成功' : '积分包创建成功',
      color: 'success'
    })

    emit('success')
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : '未知错误'
    toast.add({
      title: isEdit.value ? '更新失败' : '创建失败',
      description: errorMessage,
      color: 'error'
    })
    console.error('Failed to save credit package:', error)
  } finally {
    submitting.value = false
  }
}

// 处理取消
const handleCancel = () => {
  emit('cancel')
}

// 监听package属性变化，重新初始化表单数据
watch(() => props.package, () => {
  initFormData()
}, { immediate: true })

// 初始化表单数据
initFormData()
</script>