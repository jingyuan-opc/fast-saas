<template>
  <div class="h-screen flex flex-col bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 to-gray-950">
    <!-- 消息列表区域 -->
    <div ref="messageList" class="flex-1 overflow-y-auto">
      <!-- 欢迎界面 -->
      <div v-if="messages.length === 0" class="flex-1 flex items-center justify-center p-4">
        <div class="text-center max-w-lg">
          <!-- Logo -->
          <div class="mb-6">
            <div class="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg">
              <UIcon name="lucide:sparkles" class="w-10 h-10 text-white" />
            </div>
          </div>

          <!-- 欢迎标题 -->
          <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-3">
            {{ $t('chat.welcomeTitle') }}
          </h1>
          <p class="text-lg text-gray-600 dark:text-gray-400 mb-8">
            {{ $t('chat.welcomeSubtitle') }}
          </p>

          <!-- 快捷操作建议 -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 max-w-md mx-auto">
            <button
              v-for="suggestion in suggestions"
              :key="suggestion"
              @click="handleSuggestion(suggestion)"
              class="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-left"
            >
              <UIcon name="lucide:message-square" class="w-5 h-5 text-primary-500 mb-2 flex-shrink-0" />
              <span class="text-sm text-gray-700 dark:text-gray-300">{{ suggestion }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 消息列表 -->
      <div v-else class="max-w-3xl mx-auto py-6 space-y-6 px-4">
        <div v-for="msg in messages" :key="msg.id" class="flex gap-4">
          <!-- AI 消息 -->
          <template v-if="msg.role === 'assistant'">
            <div class="flex-shrink-0">
              <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                <UIcon name="lucide:bot" class="w-5 h-5 text-white" />
              </div>
            </div>
            <div class="flex-1">
              <UCard class="bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700">
                <template #header>
                  <div class="flex items-center gap-2">
                    <UBadge color="primary" variant="soft" size="xs">AI</UBadge>
                    <span class="text-xs text-gray-500">{{ formatTime(msg.timestamp) }}</span>
                  </div>
                </template>
                <!-- 加载中状态 -->
                <div v-if="!msg.content" class="flex items-center gap-3">
                  <div class="flex gap-1">
                    <span class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                    <span class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                    <span class="w-2 h-2 bg-primary-500 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
                  </div>
                  <span class="text-sm text-gray-500">{{ $t('chat.thinking') }}</span>
                </div>
                <!-- 消息内容 -->
                <div v-else class="prose prose-sm dark:prose-invert max-w-none">
                  <div v-html="renderMarkdown(msg.content)" />
                </div>
              </UCard>
            </div>
          </template>

          <!-- 用户消息 -->
          <template v-else>
            <div class="flex-1 flex justify-end">
              <UCard class="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800">
                <template #header>
                  <div class="flex items-center gap-2">
                    <UBadge color="neutral" variant="soft" size="xs">{{ $t('chat.you') }}</UBadge>
                    <span class="text-xs text-gray-500">{{ formatTime(msg.timestamp) }}</span>
                  </div>
                </template>
                <p class="whitespace-pre-wrap text-gray-800 dark:text-gray-200">{{ msg.content }}</p>
              </UCard>
            </div>
            <div class="flex-shrink-0">
              <div class="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                <UIcon name="lucide:user" class="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 底部输入区域 -->
    <div class="border-t border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
      <div class="max-w-3xl mx-auto p-4">
        <!-- 供应商和模型选择 -->
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <!-- 供应商选择 -->
            <USelectMenu
              v-model="selectedProviderId"
              :items="providerOptions"
              value-key="value"
              placeholder="选择供应商"
              size="sm"
              class="w-40"
              :disabled="loading"
            />

            <!-- 模型选择 -->
            <USelectMenu
              v-model="selectedModelKey"
              :items="modelOptions"
              value-key="value"
              placeholder="选择模型"
              size="sm"
              class="w-48"
              :disabled="loading || !selectedProviderId"
            />
          </div>
          <UBadge v-if="selectedModel" color="primary" variant="soft" size="xs">
            {{ selectedModel?.displayName }}
          </UBadge>
        </div>

        <!-- 输入框 -->
        <div class="flex gap-3">
          <div class="flex-1 relative">
            <UTextarea
              v-model="input"
              
              :rows="2"
              autoresize
              :max-rows="6"
              class="w-full"
              :disabled="loading"
              @keydown.enter.exact="handleEnterKey"
            />
          </div>
          <UButton
            size="lg"
            :icon="loading ? 'lucide:loader-2' : 'lucide:send'"
            :loading="loading"
            :disabled="!input.trim() || !selectedModel"
            @click="sendMessage"
          >
            {{ loading ? $t('chat.sending') : $t('chat.send') }}
          </UButton>
        </div>

        <!-- 提示信息 -->
        <p class="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
          {{ $t('chat.disclaimer') }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useToast } from '#imports'

definePageMeta({
  layout: 'nofooter',
  middleware: 'auth'
})

const { $api } = useNuxtApp()
const toast = useToast()
const { t } = useI18n()

// 状态
const messages = ref<Array<{ id: string; role: 'user' | 'assistant'; content: string; timestamp: Date }>>([])
const input = ref('')
const loading = ref(false)
const messageList = ref<HTMLElement | null>(null)

// 供应商和模型数据类型
interface ModelInfo {
  providerId: number
  modelName: string
  displayName: string
}

interface ProviderInfo {
  providerId: number
  provider: string
  displayName: string
  models: ModelInfo[]
}

// 供应商和模型选择
const providers = ref<ProviderInfo[]>([])
const selectedProviderId = ref<number | null>(null)
const selectedModelKey = ref<string | null>(null)

// 当前选中的供应商
const selectedProvider = computed<ProviderInfo | null>(() => {
  if (!selectedProviderId.value) return null
  return providers.value.find(p => p.providerId === selectedProviderId.value) || null
})

// 当前选中的模型
const selectedModel = computed<ModelInfo | null>(() => {
  if (!selectedModelKey.value) return null
  return selectedProvider.value?.models.find(m => `${m.providerId}:${m.modelName}` === selectedModelKey.value) || null
})

// 供应商选项
const providerOptions = computed(() => {
  return providers.value.map(p => ({
    label: p.displayName,
    value: p.providerId
  }))
})

// 模型选项（根据选中的供应商过滤）
const modelOptions = computed(() => {
  if (!selectedProvider.value) return []
  return selectedProvider.value.models.map(m => ({
    label: m.displayName,
    value: `${m.providerId}:${m.modelName}`
  }))
})

// 监听供应商变化，自动选择第一个模型
watch(selectedProviderId, (newProviderId) => {
  if (newProviderId) {
    const provider = providers.value.find(p => p.providerId === newProviderId)
    if (provider && provider.models.length > 0) {
      const firstModel = provider.models[0]
      selectedModelKey.value = `${firstModel.providerId}:${firstModel.modelName}`
    }
  } else {
    selectedModelKey.value = null
  }
})

// 快捷建议
const suggestions = [
  t('chat.suggestion1'),
  t('chat.suggestion2'),
  t('chat.suggestion3')
]

// 格式化时间
const formatTime = (date: Date) => {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

// 渲染 Markdown
const renderMarkdown = (content: string) => {
  if (!content) return ''
  try {
    const html = marked.parse(content, {
      breaks: true,
      gfm: true
    }) as string
    return DOMPurify.sanitize(html)
  } catch {
    return content
  }
}

// 滚动到底部
const scrollToBottom = async () => {
  await nextTick()
  if (messageList.value) {
    messageList.value.scrollTop = messageList.value.scrollHeight
  }
}

// 监听消息变化，自动滚动
watch(messages, () => {
  scrollToBottom()
}, { deep: true })

// 加载供应商和模型列表
onMounted(async () => {
  try {
    const data = await $api.get<ProviderInfo[]>('/api/chat/providers')
    providers.value = data

    // 默认选择第一个供应商
    if (data.length > 0) {
      selectedProviderId.value = data[0].providerId
    }
  } catch (error) {
    toast.add({
      title: t('chat.loadModelsFailed'),
      color: 'error'
    })
  }
})

// 处理建议点击
const handleSuggestion = (suggestion: string) => {
  input.value = suggestion
}

// 处理回车键
const handleEnterKey = (e: KeyboardEvent) => {
  if (e.shiftKey) return // Shift+Enter 换行
  e.preventDefault()
  sendMessage()
}

// 发送消息
async function sendMessage() {
  if (!input.value.trim() || !selectedModel.value || loading.value) return

  const userMessage = input.value.trim()

  // 添加用户消息
  messages.value.push({
    id: crypto.randomUUID(),
    role: 'user',
    content: userMessage,
    timestamp: new Date()
  })

  input.value = ''
  loading.value = true

  // AI 回复占位
  const aiMessageId = crypto.randomUUID()
  messages.value.push({
    id: aiMessageId,
    role: 'assistant',
    content: '',
    timestamp: new Date()
  })

  try {
    // 获取认证 token
    const token = localStorage.getItem('auth_token')
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        message: userMessage,
        providerId: selectedModel.value.providerId,
        modelName: selectedModel.value.modelName
      })
    })

    if (!response.ok) {
      throw new Error(t('chat.requestFailed'))
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error(t('chat.streamError'))

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const jsonStr = line.slice(6)
          if (jsonStr.trim() === '[DONE]') continue

          try {
            const data = JSON.parse(jsonStr)

            if (data.content) {
              const aiMessage = messages.value.find(m => m.id === aiMessageId)
              if (aiMessage) {
                aiMessage.content += data.content
              }
            }

            if (data.error) {
              throw new Error(data.error)
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue
            throw e
          }
        }
      }
    }
  } catch (error: any) {
    // 移除占位消息
    const index = messages.value.findIndex(m => m.id === aiMessageId)
    if (index !== -1) {
      messages.value.splice(index, 1)
    }

    toast.add({
      title: t('chat.sendFailed'),
      description: error.message || t('chat.unknownError'),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

// 清除对话
async function clearChat() {
  try {
    await $api.post('/api/chat/clear')
    messages.value = []
    toast.add({
      title: t('chat.chatCleared'),
      color: 'success'
    })
  } catch (error) {
    // 即使清除失败也重置本地状态
    messages.value = []
    toast.add({
      title: t('chat.clearFailed'),
      color: 'warning'
    })
  }
}
</script>

<style scoped>
/* Prose 样式覆盖 */
:deep(.prose) {
  --tw-prose-body: #374151;
  --tw-prose-headings: #111827;
  --tw-prose-links: #0ea5e9;
}

:deep(.prose p) {
  margin-top: 0.75em;
  margin-bottom: 0.75em;
}

:deep(.prose ul),
:deep(.prose ol) {
  margin-top: 0.5em;
  margin-bottom: 0.5em;
  padding-left: 1.5em;
}

:deep(.prose code) {
  background-color: rgba(0, 0, 0, 0.05);
  padding: 0.125em 0.25em;
  border-radius: 0.25em;
  font-size: 0.875em;
}

:deep(.prose pre) {
  background-color: rgba(0, 0, 0, 0.05);
  padding: 0.75em 1em;
  border-radius: 0.5em;
  overflow-x: auto;
}

:deep(.dark .prose code),
:deep(.dark .prose pre) {
  background-color: rgba(255, 255, 255, 0.1);
}

:deep(.prose pre code) {
  background-color: transparent;
  padding: 0;
}
</style>
