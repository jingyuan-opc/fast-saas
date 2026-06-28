<template>
  <div class="ai-provider-form">
    <UForm :state="formData" :schema="schema" :field-wrapper="false" @submit="handleSubmit">
      <div class="space-y-6">
        <!-- 供应商选择 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="供应商" name="provider" required>
            <USelectMenu v-model="selectedProviderOption" :items="providerSelectOptions" value-key="value"
              placeholder="选择供应商" @update:model-value="handleProviderSelectChange" />
          </UFormField>

          <!-- 自定义供应商标识输入 -->
          <UFormField v-if="isCustomProvider" label="供应商标识" name="customProviderKey" required>
            <UInput v-model="formData.provider" placeholder="如：my-provider" />
          </UFormField>

          <UFormField v-else label="显示名称" name="displayName" required>
            <UInput v-model="formData.displayName" placeholder="如：OpenAI、智谱AI" />
          </UFormField>
        </div>

        <!-- 自定义供应商的显示名称 -->
        <div v-if="isCustomProvider" class="grid grid-cols-2 gap-4">
          <UFormField label="显示名称" name="displayName" required>
            <UInput v-model="formData.displayName" placeholder="如：我的供应商" />
          </UFormField>
        </div>

        <!-- API配置 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="API密钥" name="apiKey">
            <UInput v-model="formData.apiKey" type="password" placeholder="输入API密钥" />
          </UFormField>

          <UFormField label="API基础URL" name="baseUrl">
            <UInput v-model="formData.baseUrl" placeholder="如：https://api.openai.com/v1" />
          </UFormField>
        </div>

        <!-- 模型列表 -->
        <div class="mb-4">
          <div class="flex items-center justify-between mb-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">可用模型</span>
            <UButton variant="ghost" size="sm" icon="lucide:plus" @click="addModel">
              新增
            </UButton>
          </div>
          <div class="space-y-2">
            <div v-for="(model, index) in formData.models" :key="index"
              class="flex items-center gap-2 p-2 border border-gray-200 dark:border-gray-700 rounded-lg">
              <UInput v-model="formData.models[index]" placeholder="模型名称" class="flex-1" size="sm" />
              <UButton variant="ghost" size="xs" icon="lucide:trash-2" color="error" @click="removeModel(index)" />
            </div>
            <div v-if="formData.models.length === 0" class="text-center text-gray-500 py-4">
              暂无模型，请点击新增
            </div>
          </div>
        </div>

        <!-- 新增模型对话框 -->
        <UModal v-model:open="showAddModelDialog" title="添加模型">
          <template #body>
            <div class="p-4">
              <UFormField label="模型名称" required>
                <UInput v-model="newModelName" placeholder="如：gpt-4o、glm-4-plus" />
              </UFormField>
            </div>
          </template>
          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton variant="ghost" @click="showAddModelDialog = false">取消</UButton>
              <UButton color="primary" @click="confirmAddModel">确认</UButton>
            </div>
          </template>
        </UModal>
      </div>

      <div class="flex justify-end gap-2 mt-6">
        <UButton variant="ghost" @click="emit('cancel')">取消</UButton>
        <UButton type="submit" color="primary" :loading="submitting">
          {{ props.model ? '更新' : '创建' }}
        </UButton>
      </div>
    </UForm>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { z } from 'zod'
import {
  AI_PROVIDER_OPTIONS,
  DEFAULT_PROVIDER_MODELS,
  type AiProviderType
} from '@@/shared/types/ai-provider'
import type { AiProviderInfo, CreateAiProviderRequest } from '@@/shared/types/ai-provider'

// Props
const props = defineProps<{
  model: AiProviderInfo | null
}>()

// Emits
const emit = defineEmits<{
  success: []
  cancel: []
}>()

const { $api } = useNuxtApp()
const toast = useToast()

// 表单数据
const formData = ref<CreateAiProviderRequest>({
  provider: 'openai',
  displayName: '',
  baseUrl: '',
  apiKey: '',
  models: [],
  sortOrder: 0,
})

const submitting = ref(false)
const showAddModelDialog = ref(false)
const newModelName = ref('')
const isCustomProvider = ref(false)
const selectedProviderOption = ref<string>('')

const providerOptions = AI_PROVIDER_OPTIONS

// 供应商选择选项（包含自定义选项）
const providerSelectOptions = computed(() => [
  ...providerOptions.map(p => ({ label: p.label, value: p.value })),
  { label: '自定义供应商', value: '__custom__' }
])

// 表单验证
const schema = z.object({
  provider: z.string().min(1, '请选择供应商'),
  displayName: z.string().min(1, '请输入显示名称'),
  models: z.array(z.string()).min(1, '至少需要一个模型'),
})

// 监听 model 变化，填充表单数据
watch(() => props.model, (newModel) => {
  if (newModel) {
    formData.value = {
      provider: newModel.provider,
      displayName: newModel.displayName,
      baseUrl: newModel.baseUrl || '',
      apiKey: '',
      models: [...(newModel.models || [])],
      sortOrder: newModel.sortOrder,
    }
    // 编辑模式：检查是否为预设供应商
    const isPreset = providerOptions.some(o => o.value === newModel.provider)
    isCustomProvider.value = !isPreset
    selectedProviderOption.value = isPreset ? newModel.provider : '__custom__'
  } else {
    // 重置表单
    formData.value = {
      provider: 'openai',
      displayName: '',
      baseUrl: '',
      apiKey: '',
      models: [],
      sortOrder: 0,
    }
    isCustomProvider.value = false
    selectedProviderOption.value = ''
  }
}, { immediate: true })

// 供应商选择变化处理
const handleProviderSelectChange = (value: string) => {
  if (value === '__custom__') {
    // 自定义供应商
    isCustomProvider.value = true
    formData.value.provider = ''
    formData.value.displayName = ''
    formData.value.baseUrl = ''
    formData.value.models = []
  } else {
    // 预设供应商
    isCustomProvider.value = false
    formData.value.provider = value
    const option = providerOptions.find(o => o.value === value)
    if (option) {
      formData.value.displayName = option.label
      formData.value.baseUrl = formData.value.baseUrl || option.defaultBaseUrl
      // 如果是新建模式，加载默认模型
      const defaultModels = DEFAULT_PROVIDER_MODELS[value as AiProviderType]
      if (defaultModels && !props.model) {
        formData.value.models = defaultModels.map(m => m.name)
      }
    }
  }
}

// 添加模型
const addModel = () => {
  newModelName.value = ''
  showAddModelDialog.value = true
}

// 确认添加模型
const confirmAddModel = () => {
  if (newModelName.value.trim()) {
    formData.value.models.push(newModelName.value.trim())
    showAddModelDialog.value = false
    newModelName.value = ''
  }
}

// 删除模型
const removeModel = (index: number) => {
  formData.value.models.splice(index, 1)
}

// 提交表单
const handleSubmit = async () => {
  try {
    submitting.value = true

    const data: CreateAiProviderRequest = {
      provider: formData.value.provider,
      displayName: formData.value.displayName,
      baseUrl: formData.value.baseUrl || undefined,
      apiKey: formData.value.apiKey || undefined,
      models: formData.value.models,
      sortOrder: formData.value.sortOrder,
    }

    if (props.model) {
      // 编辑模式
      await $api.put(`/api/admin/ai-providers/${props.model.id}`, data)
      toast.add({ title: '更新成功', color: 'success' })
    } else {
      // 创建模式
      await $api.post('/api/admin/ai-providers', data)
      toast.add({ title: '创建成功', color: 'success' })
    }

    emit('success')
  } finally {
    submitting.value = false
  }
}
</script>
