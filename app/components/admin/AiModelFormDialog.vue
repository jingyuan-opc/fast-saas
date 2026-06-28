<template>
  <div class="ai-model-form">
    <UForm :state="formData" :schema="schema" :field-wrapper="false" @submit="handleSubmit">
      <div class="space-y-6">
        <!-- 供应商和模型名称 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="供应商" name="provider" required>
            <USelectMenu v-model="formData.provider" :items="providerOptions" value-key="value"
              placeholder="选择供应商" />
          </UFormField>

          <UFormField label="模型名称" name="modelName" required>
            <UInput v-model="formData.modelName" placeholder="如：gpt-4、 glm-4" />
          </UFormField>
        </div>

        <!-- 显示名称 -->
        <UFormField label="显示名称" name="displayName" required>
          <UInput v-model="formData.displayName" placeholder="如：GPT-4、智谱GLM-4" />
        </UFormField>

        <!-- 输入类型和输出类型 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="输入类型" name="inputType">
            <USelectMenu v-model="formData.inputType" :items="inputTypeOptions" value-key="value" />
          </UFormField>

          <UFormField label="输出类型" name="outputType">
            <USelectMenu v-model="formData.outputType" :items="outputTypeOptions" value-key="value" />
          </UFormField>
        </div>

        <!-- API密钥 -->
        <UFormField label="API密钥" name="apiKey">
          <UInput v-model="formData.apiKey" type="password" placeholder="输入API密钥" />
          <p v-if="model" class="text-xs text-gray-500 dark:text-gray-400 mt-1">
            留空则保持不变
          </p>
        </UFormField>

        <!-- API基础URL -->
        <UFormField label="API基础URL" name="baseUrl">
          <UInput v-model="formData.baseUrl" placeholder="可选，留空使用默认URL" />
        </UFormField>

        <!-- 模型参数 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="默认温度" name="defaultTemperature">
            <UInput v-model="formData.defaultTemperature" type="number" step="0.1" min="0" max="2"
              placeholder="0.7" />
          </UFormField>

          <UFormField label="默认最大Tokens" name="defaultMaxTokens">
            <UInput v-model="formData.defaultMaxTokens" type="number" min="1" placeholder="4096" />
          </UFormField>
        </div>

        <!-- 是否支持流式和排序 -->
        <div class="grid grid-cols-2 gap-4">
          <UFormField label="支持流式输出" name="supportsStreaming">
            <USelectMenu v-model="formData.supportsStreaming" :items="streamingOptions" value-key="value" />
          </UFormField>

          <UFormField label="排序" name="sortOrder">
            <UInput v-model="formData.sortOrder" type="number" min="0" placeholder="0" />
          </UFormField>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-200 dark:border-gray-700">
        <UButton variant="outline" @click="$emit('cancel')">
          取消
        </UButton>
        <UButton type="submit" :loading="submitting" icon="lucide:check">
          {{ model ? '更新' : '保存' }}
        </UButton>
      </div>
    </UForm>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { z } from 'zod'
import {
  AI_MODEL_PROVIDERS,
  AI_INPUT_TYPES,
  AI_OUTPUT_TYPES,
  type AiModelInfo,
  type AiModelProvider,
  type AiModelInputType,
  type AiModelOutputType,
} from '@@/shared/types/ai-model'

// Props
const props = defineProps<{
  model: AiModelInfo | null
}>()

// Emits
const emit = defineEmits<{
  success: []
  cancel: []
}>()

const { $api } = useNuxtApp()
const toast = useToast()

// 表单数据
const formData = ref({
  provider: 'openai' as AiModelProvider,
  modelName: '',
  displayName: '',
  inputType: 'text' as AiModelInputType,
  outputType: 'text' as AiModelOutputType,
  apiKey: '',
  baseUrl: '',
  defaultTemperature: '',
  defaultMaxTokens: undefined as number | undefined,
  supportsStreaming: 'yes' as 'yes' | 'no',
  sortOrder: 0,
})

// 表单验证
const schema = z.object({
  provider: z.enum(['openai', 'zhipu', 'openrouter', 'volcengine']),
  modelName: z.string().min(1, '请输入模型名称'),
  displayName: z.string().min(1, '请输入显示名称'),
  inputType: z.enum(['text', 'image', 'video', 'audio', 'multimodal']),
  outputType: z.enum(['text', 'image', 'video', 'audio', 'embedding']),
})

// 下拉选项
const providerOptions = AI_MODEL_PROVIDERS
const inputTypeOptions = AI_INPUT_TYPES
const outputTypeOptions = AI_OUTPUT_TYPES
const streamingOptions = [
  { value: 'yes', label: '是' },
  { value: 'no', label: '否' },
]

// 提交状态
const submitting = ref(false)

// 监听 model 变化，填充表单数据
watch(() => props.model, (newModel) => {
  if (newModel) {
    formData.value = {
      provider: newModel.provider,
      modelName: newModel.modelName,
      displayName: newModel.displayName,
      inputType: newModel.inputType,
      outputType: newModel.outputType,
      apiKey: '', // 编辑时不显示已有密钥
      baseUrl: newModel.baseUrl || '',
      defaultTemperature: newModel.defaultTemperature || '',
      defaultMaxTokens: newModel.defaultMaxTokens,
      supportsStreaming: newModel.supportsStreaming,
      sortOrder: newModel.sortOrder,
    }
  } else {
    // 重置表单
    formData.value = {
      provider: 'openai',
      modelName: '',
      displayName: '',
      inputType: 'text',
      outputType: 'text',
      apiKey: '',
      baseUrl: '',
      defaultTemperature: '',
      defaultMaxTokens: undefined,
      supportsStreaming: 'yes',
      sortOrder: 0,
    }
  }
}, { immediate: true })

// 提交表单
const handleSubmit = async () => {
  try {
    submitting.value = true

    // 构建请求数据
    const data: Record<string, any> = {
      displayName: formData.value.displayName,
      inputType: formData.value.inputType,
      outputType: formData.value.outputType,
      defaultTemperature: formData.value.defaultTemperature || undefined,
      defaultMaxTokens: formData.value.defaultMaxTokens,
      supportsStreaming: formData.value.supportsStreaming,
      sortOrder: formData.value.sortOrder,
    }

    // 只在有值时添加可选字段
    if (formData.value.apiKey) {
      data.apiKey = formData.value.apiKey
    }
    if (formData.value.baseUrl) {
      data.baseUrl = formData.value.baseUrl
    }

    if (props.model) {
      // 编辑模式
      await $api.put(`/api/admin/ai-models/${props.model.id}`, data)
      toast.add({ title: '更新成功', color: 'success' })
    } else {
      // 创建模式
      data.provider = formData.value.provider
      data.modelName = formData.value.modelName
      await $api.post('/api/admin/ai-models', data)
      toast.add({ title: '创建成功', color: 'success' })
    }

    emit('success')
  } finally {
    submitting.value = false
  }
}
</script>
