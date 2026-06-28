<template>
  <div class="flex bg-gray-50 dark:bg-gray-950 dheight">
    <!-- 左侧可收缩栏 - 生成历史列表 -->
    <aside :class="[
      'bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-all duration-300 ease-in-out relative z-20 h-full',
      isDrawerOpen ? 'w-60' : 'w-0 overflow-hidden',
      !isDrawerOpen ? 'border-r-0' : 'border-r border-gray-200 dark:border-gray-800',
      'mobile-sidebar'
    ]">
      <div class="h-full flex flex-col">
        <!-- 左侧栏头部 -->
        <div
          class="p-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800 flex items-center justify-between">
          <h2 v-show="isDrawerOpen" class="text-lg font-semibold text-gray-900 dark:text-white">{{ $t('nav.aiHistory')
          }}</h2>
          <UButton color="primary" variant="ghost" size="md" @click="toggleSidebar"
            class="hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            :title="isDrawerOpen ? '收起生成历史列表' : '展开生成历史列表'">
            <Icon :name="isDrawerOpen ? 'lucide:chevron-left' : 'lucide:chevron-right'" class="w-5 h-5" />
          </UButton>
        </div>

        <!-- 分类展示 -->
        <div v-show="isDrawerOpen"
          class="p-4 border-b border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-800/50 overflow-x-auto">
          <div class="flex space-x-2 min-w-max">
            <button v-for="category in categories" :key="category.value" :class="[
              'px-3 py-1 rounded-full text-sm font-medium transition-all',
              selectedCategory == category.value
                ? 'bg-gray-600 dark:bg-gray-400 text-white dark:text-gray-900 shadow-md'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'

            ]" @click="selectCategory(category.value)">
              {{ category.label }}
            </button>
          </div>
        </div>

        <!-- 生成历史列表 -->
        <div v-show="isDrawerOpen" class="flex-1 overflow-y-auto p-4">
          <!-- 加载状态 -->
          <div v-if="loading" class="text-center py-8">
            <UIcon name="lucide:loader-2" class="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400 dark:text-gray-500" />
            <p class="text-sm text-xs text-gray-500 dark:text-gray-400">{{ $t('common.loading') }}</p>
          </div>

          <!-- 空状态 -->
          <div v-else-if="sessions.length === 0" class="text-center py-8">
            <UIcon name="lucide:folder-open" class="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
            <p class="text-sm text-xs text-gray-500 dark:text-gray-400">{{ $t('aiHistory.noSessions') }}</p>
          </div>

          <!-- 生成历史列表 -->
          <div v-else class="space-y-2">
            <div v-for="session in sessions" :key="session.id" :class="[
              'glass-card p-3 cursor-pointer transition-all hover:shadow-sm',
              selectedSession?.id === session.id
                ? 'ring-2 ring-primary-500/20 bg-white dark:bg-gray-800'
                : ''
            ]" @click="selectSession(session)">
              <div class="flex items-start justify-between">
                <div class="flex-1 min-w-0">
                  <h3 class="font-medium text-sm text-gray-700 dark:text-gray-300 truncate">{{ session.title }}</h3>

                  <UBadge color="secondary" variant="soft" size="sm" class="mt-1">
                    {{ getTaskTypeLabel(session.taskType) }}
                  </UBadge>
                </div>

                <!-- 删除按钮 -->
                <UButton color="warning" variant="ghost" size="xs" @click.stop="deleteSession(session.id)"
                  :disabled="deleting" :title="$t('common.delete')">
                  <Icon name="lucide:trash-2" class="w-3 h-3" />
                </UButton>
              </div>
            </div>
          </div>

          <!-- 加载更多 -->
          <div v-if="hasMore && !loading" class="text-center mt-4">
            <UButton variant="outline" size="sm" @click="loadMore" :disabled="loading">
              {{ $t('common.loadMore') }}
            </UButton>
          </div>
        </div>
      </div>
    </aside>

    <!-- 固定展开按钮 (侧边栏收起时显示) -->
    <button v-show="!isDrawerOpen" @click="toggleSidebar"
      class="fixed left-4 top-1/2 -translate-y-1/2 z-30  rounded-full p-3 hover:shadow-xl transition-all duration-200 md:left-8 expand-btn"
      style="width:50px;height:50px;border:1px solid #e5e7eb;" title="展开生成历史列表">
      <Icon color="primary" name="lucide:panel-left-open" class="w-5 h-5 text-gray-400 dark:text-gray-500" />
    </button>

    <!-- 主内容区域 -->
    <div class="flex-1 flex flex-col transition-all duration-300 ease-in-out  h-full">
      <div
        class="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-6 py-4 sticky top-0 z-20">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <!-- 侧边栏切换按钮 -->
            <UButton v-if="!isDrawerOpen" color="primary" variant="ghost" size="sm" @click="toggleSidebar"
              class="md:hidden">
              <Icon name="lucide:panel-left-open" class="w-4 h-4" />
            </UButton>

            <h1 class="text-xl font-semibold text-gray-900 dark:text-white">
              {{ selectedSession?.title || '' }}
            </h1>
          </div>

          <!-- 操作按钮 -->
          <div v-if="selectedSession" class="flex items-center space-x-2">
            <!-- 轮询状态指示器 -->
            <div v-if="isPolling" class="flex items-center text-blue-600">
              <UIcon name="lucide:loader-2" class="w-4 h-4 animate-spin mr-2" />
              <span class="text-sm">processing</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 内容区域 -->
      <div class="flex-1 overflow-auto">
        <div class="max-w-6xl mx-auto p-3 mt-6">
          <!-- 未选择生成历史的空状态 -->
          <div v-if="!selectedSession"
            class="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-20">
            <UIcon name="lucide:folder-open" class="w-16 h-16 mb-4 text-gray-400 dark:text-gray-500" />
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ $t('aiHistory.selectSession') }}</p>
            <UButton color="primary" variant="outline" @click="toggleSidebar" v-if="!isDrawerOpen">
              <Icon name="lucide:panel-left-open" class="w-4 h-4 mr-2" />
              {{ $t('aiHistory.openSessionList') }}
            </UButton>
          </div>

          <!-- 生成历史内容展示 -->
          <div v-else class="space-y-6">
            <!-- 加载状态 -->
            <div v-if="sessionLoading" class="text-center py-12">
              <UIcon name="lucide:loader-2"
                class="w-8 h-8 animate-spin mx-auto mb-2 text-gray-400 dark:text-gray-500" />
              <p class="text-xs text-gray-500 dark:text-gray-400">{{ $t('common.loading') }}</p>
            </div>

            <!-- 生成历史结果列表 -->
            <div v-else-if="sessionResults.length > 0" class="space-y-6 mb-3">
              <div v-for="(result, index) in sessionResults" :key="result.taskId">
                <!-- 任务头部 -->
                <div class="flex items-center justify-between mb-4">
                  <div class="flex items-center space-x-3">
                    <!-- 状态图标 -->
                    <UIcon :name="getStatusIcon(result.status)" :class="[
                      'w-5 h-5',
                      {
                        'animate-spin text-blue-500': result.status === TaskStatus.PENDING,
                        'text-green-500': result.status === TaskStatus.COMPLETED,
                        'text-red-500': result.status === TaskStatus.FAILED,
                        'text-gray-500': result.status === TaskStatus.CANCELLED
                      }
                    ]" />


                    <!-- 结果类型标签 -->
                    <UBadge variant="soft" size="sm">
                      {{ getResultTypeLabel(result.resultType || 'image') }}
                    </UBadge>
                  </div>
                </div>

                <!-- 内容展示 -->
                <div class="mt-4">

                  <template v-if="result.status === TaskStatus.COMPLETED">
                    <!-- 图片结果 -->
                    <div v-if="result.resultType === 'image' && result.resultData" class="space-y-4">
                      <MultiFilePreview :images="getImageArray(result.resultData)" />
                    </div>

                    <!-- 文本结果 -->
                    <div v-else-if="result.resultType === 'text' && result.resultData"
                      class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
                      <pre
                        class="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{{ result?.resultData?.content }}</pre>

                      <!-- 文本操作按钮 -->
                      <div class="mt-3 flex justify-end">
                        <UButton color="neutral" variant="outline" size="sm"
                          @click="copyText(result?.resultData?.content)">
                          <Icon name="lucide:copy" class="w-4 h-4 mr-2" />
                          Copy
                        </UButton>
                      </div>
                    </div>

                    <!-- 音频结果 -->
                    <div v-else-if="result.resultType === 'audio' && result.resultData"
                      class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
                      <div v-for="(audio, idx) in getAudioArray(result.resultData)" :key="idx" class="mb-4 last:mb-0">
                        <audio :src="audio.url || audio" controls class="w-full max-w-lg rounded-lg"></audio>
                        <div v-if="audio.name" class="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          {{ audio.name }}
                        </div>
                      </div>
                    </div>

                    <!-- 视频结果 -->
                    <div v-else-if="result.resultType === 'video' && result.resultData"
                      class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
                      <div v-for="(video, idx) in getVideoArray(result.resultData)" :key="idx" class="mb-4 last:mb-0">
                        <video :src="video.url || video" controls class="w-full max-w-2xl rounded-lg"></video>
                        <div v-if="video.name" class="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          {{ video.name }}
                        </div>
                      </div>
                    </div>

                  </template>

                  <div v-if="result.status === TaskStatus.FAILED" class="text-yellow-500 text-sm">
                    {{ result.resultData }}
                  </div>

                </div>
              </div>
            </div>

            <!-- 空结果状态 -->
            <div v-else-if="!sessionLoading"
              class="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 py-20">
              <UIcon name="lucide:inbox" class="w-16 h-16 mb-4 text-gray-400 dark:text-gray-500" />
              <p class="text-sm text-gray-700 dark:text-gray-300 mb-2">{{ $t('aiHistory.noResults') }}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400">{{ $t('aiHistory.noResultsDescription') }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
import { nextTick } from 'vue'
import { TaskStatus } from '@@/shared/types/task'
import type { AiSessionList, AiSessionResultItem } from '@@/shared/types/ai-session'

// 页面元信息
definePageMeta({
  middleware: 'auth',
  layout: 'nofooter',
  title: 'AI 生成历史',
  description: 'AI生成任务的生成历史和结果'
})

// 响应式数据
const { $api } = useNuxtApp()
const route = useRoute()

// 左侧栏状态
const isDrawerOpen = ref(true)
const isMobile = ref(false)
const loading = ref(false)
const sessionLoading = ref(false)
const deleting = ref(false)

const sessions = ref<AiSessionList[]>([])
const selectedSession = ref<AiSessionList | null>(null)
const sessionResults = ref<AiSessionResultItem[]>([])

// 分类相关
const categories = ref([
  { label: $t(`taskTypes.image_generation`), value: 'image_generation' },

])
const selectedCategory = ref(null)

// 分页相关
const pagination = ref({
  page: 1,
  size: 10,
  totalItems: 0,
  totalPages: 0
})

const hasMore = computed(() => pagination.value.page < pagination.value.totalPages)

// 轮询相关
const { startPolling, stopPolling, isPolling, taskStatus } = useAsyncTask()
const pollingTaskId = ref<number>(0)

// 方法：获取生成历史列表
const fetchSessions = async (reset = false) => {


  loading.value = true
  try {
    const params = {
      page: reset ? 1 : pagination.value.page,
      size: pagination.value.size,
      taskType: selectedCategory.value
    }

    const response = await $api.get<any>('/api/ai-sessions', { query: params })

    if (reset) {
      sessions.value = response.items
    } else {
      sessions.value.push(...response.items)
    }

    pagination.value = response.pagination
  } catch (error: any) {
    console.error('Failed to fetch sessions:', error)
  } finally {
    loading.value = false
  }

}

// 方法：选择分类
const selectCategory = (category: string) => {
  selectedCategory.value = category
  // 重置分页并重新获取数据
  pagination.value.page = 1
  console.log(selectedCategory.value, category, selectedCategory.value === category)
  fetchSessions(true)
}

// 方法：加载更多
const loadMore = async () => {
  pagination.value.page += 1
  await fetchSessions(false)
}

// 方法：选择生成历史
const selectSession = async (session: AiSessionList) => {
  selectedSession.value = session
  sessionLoading.value = true
  sessionResults.value = []

  nextTick(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })

  try {
    const response = await $api.get<any>(`/api/ai-sessions/${session.id}`)
    sessionResults.value = (response as any[]) || []

    // 检查最后一个结果是否需要轮询
    checkAndStartPolling()
  } catch (error: any) {
    console.error('Failed to fetch session detail:', error)
  } finally {
    sessionLoading.value = false
  }
}

// 方法：检查并开始轮询
const checkAndStartPolling = async () => {
  if (sessionResults.value.length === 0) return

  const lastResult = sessionResults.value[sessionResults.value.length - 1]!

  if (lastResult.status === TaskStatus.PENDING && lastResult.taskId) {
    pollingTaskId.value = lastResult.taskId

    const taskData = await startPolling(lastResult.taskId, {
      interval: 5000,
      onError: (error) => {
        console.error('Task polling error:', error)
        pollingTaskId.value = 0
      }
    })
    // 任务完成，刷新生成历史详情
    // if (selectedSession.value) {
    //   selectSession(selectedSession.value)
    // }
    lastResult.status = TaskStatus.COMPLETED
    lastResult.resultData = taskData
    console.log('轮询任务完成:', taskData)
  }
}


// 方法：删除生成历史
const deleteSession = async (sessionId: number) => {


  deleting.value = true

  try {
    await $api.delete(`/api/ai-sessions/${sessionId}`)

    // 如果删除的是当前选中的生成历史，清除选中状态
    if (selectedSession.value?.id === sessionId) {
      selectedSession.value = null
      sessionResults.value = []
    }
    sessions.value = sessions.value.filter(s => s.id !== sessionId)

    // 停止轮询
    stopPolling()
    pollingTaskId.value = 0
    if (sessions.value.length === 0) {
      fetchSessions(false)
    }

  } catch (error: any) {
    console.error('Failed to delete session:', error)
  } finally {
    deleting.value = false
  }
}

// 方法：获取图片数组
const getImageArray = (resultData: any) => {
  if (Array.isArray(resultData)) {
    return resultData
  }
  if (resultData.images) {
    return resultData.images
  }
  if (resultData.url) {
    return [resultData]
  }
  return []
}

// 方法：获取音频数组
const getAudioArray = (resultData: any) => {
  if (Array.isArray(resultData)) {
    return resultData
  }
  if (resultData.audios) {
    return resultData.audios
  }
  if (resultData.url) {
    return [resultData]
  }
  return []
}

// 方法：获取视频数组
const getVideoArray = (resultData: any) => {
  if (Array.isArray(resultData)) {
    return resultData
  }
  if (resultData.videos) {
    return resultData.videos
  }
  if (resultData.url) {
    return [resultData]
  }
  return []
}

// 方法：切换侧边栏
const toggleSidebar = () => {
  isDrawerOpen.value = !isDrawerOpen.value
}



// 方法：复制文本
const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    // 显示成功提示
    // 这里可以添加toast提示
  } catch (error) {
    console.error('Failed to copy text:', error)
  }
}


// 工具函数：获取状态图标
const getStatusIcon = (status: string) => {
  switch (status) {
    case TaskStatus.PENDING:
      return 'lucide:loader-circle'
    case TaskStatus.PROCESSING:
      return 'lucide:loader-circle'
    case TaskStatus.COMPLETED:
      return 'lucide:circle-check'
    case TaskStatus.FAILED:
      return 'lucide:alert-circle'
    case TaskStatus.CANCELLED:
      return 'lucide:cancel'
    default:
      return 'lucide:help-circle'
  }
}



// 工具函数：获取任务类型标签
const getTaskTypeLabel = (taskType: string) => {
  const { t } = useI18n()
  return t(`taskTypes.${taskType}`)
}


// 工具函数：获取结果类型标签
const getResultTypeLabel = (resultType: string) => {

  return resultType
}

// 生命周期
onMounted(async () => {
  await fetchSessions(true)

  // 处理路由参数sessionId
  const sessionId = route.query.sessionId as string
  if (sessionId) {
    const parsedSessionId = parseInt(sessionId)
    if (!isNaN(parsedSessionId)) {
      // 查找是否在已加载的sessions中
      const session = sessions.value.find(s => s.id === parsedSessionId)
      if (session) {
        await selectSession(session)
      } else {
        // 如果不在已加载的sessions中，直接获取该session
        try {
          const response = await $api.get<any>(`/api/ai-sessions/${parsedSessionId}`)
          if (response && response.length > 0) {
            selectedSession.value = {
              id: parsedSessionId,
              title: response[0]?.title || 'Unknown Session',
              taskType: 'template_creation'
            }
            sessionResults.value = response
            // 检查最后一个结果是否需要轮询
            checkAndStartPolling()
          }
        } catch (error) {
          console.error('Failed to fetch session by id:', error)
        }
      }
    }
  }


})

onUnmounted(() => {
  stopPolling()

})
</script>

<style scoped>
/* 基础样式重置 */
.image-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
}
.dheight{
  height:calc(100vh - 65px) 
}
/* 响应式布局优化 */
@media (max-width: 767px) {

  /* 移动端侧边栏样式 */
  .mobile-sidebar {
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  }

  .mobile-sidebar-closed {
    transform: translateX(-100%);
  }

  .mobile-sidebar-open {
    transform: translateX(0);
  }

  /* 移动端内容区域适配 */
  .max-w-6xl {
    max-width: 100%;
    padding: 1rem;
  }

  /* 固定展开按钮的响应式调整 */
  .expand-btn {
    left: 1rem !important;
  }
}

@media (min-width: 768px) and (max-width: 1023px) {

  /* 平板端优化 */
  .image-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {

  /* 桌面端优化 */
  .image-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* 优化图片悬停效果在移动端的表现 */
@media (hover: none) {
  .image-hover-overlay {
    opacity: 0.8;
  }
}

/* 侧边栏过渡优化 */
.sidebar-transition {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 内容区域过渡优化 */
main {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 生成历史卡片优化 */
.sessions-list-item {
  transition: all 0.2s ease;
}

.sessions-list-item:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 图片卡片优化 */
.image-grid>div {
  transition: all 0.2s ease;
}

.image-grid>div:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
}

/* 进度条优化 */
.progress-bar {
  transition: width 0.3s ease;
}
</style>