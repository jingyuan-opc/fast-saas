<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950">
    <!-- 页面头部 -->
    <div
      class="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md px-6 py-4">
      <div class="max-w-6xl mx-auto flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900 dark:text-white">AI生图功能示例，展示如何使用异步队列、任务处理、任务轮询、结果展示、AI生成历史等</h1>
      </div>
    </div>

    <div class="mx-auto w-full px-4 py-8">
    
       
        <div>
          <div class="glass-card">
            <div class="p-6">
                    <textarea v-model="prompt" placeholder="请输入提示词文本..." class="w-full p-2 mb-4 border rounded"></textarea>
              <!-- 文件上传区域 -->
              <div class="mb-6">
                <h3 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">上传参考图</h3>

                <!-- 使用FileUploader组件 -->
                <FileUploader v-model="uploadedImages" :max-size="5" :allowed-types="['image/jpeg', 'image/png']"
                  target-folder="test/" :disabled="submitting"
                  @upload-complete="handleUploadComplete" @upload-error="handleUploadError" />
              </div>

    
              <div class="mb-4 mt-4">
                此功能仅为演示流程，完全按照真实的流程进行了后端接口处理，只是后端没有真正调用大模型生成图片，会直接返回模拟的图片地址
              </div>
              <!-- 提交按钮 -->
              <div class="flex justify-end mt-2">
                <UButton color="primary" variant="solid" size="lg" :loading="submitting"
                  :disabled="prompt.length === 0" @click="submitGeneration">
                  <Icon name="lucide:image" class="w-4 h-4 mr-2" />
                  提交
                </UButton>
              </div>

              <!-- 任务提交后的提示区域 -->
              <div v-if="taskSubmitted && sessionId"
                class="mt-6 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg border border-primary-200 dark:border-primary-800">
                <div class="flex items-start">
                  <Icon name="lucide:info"
                    class="w-5 h-5 text-primary-600 dark:text-primary-400 mt-0.5 mr-3 flex-shrink-0" />
                  <div class="flex-1">
                    <p class="text-sm text-primary-800 dark:text-primary-200 mb-3">
                      您可以离开此页面，稍后可在生成历史页查看结果
                    </p>
                    <UButton color="primary" variant="outline" size="sm"
                      @click="navigateTo(`/ai-sessions?sessionId=${sessionId}`)">
                      <Icon name="lucide:clock" class="w-4 h-4 mr-2" />
                     查看历史
                    </UButton>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="glass-card mt-5" v-if="generationResult">
   

            <!-- Content -->
            <div class="p-6">
              <!-- 结果状态 -->
              <div class="space-y-4">
                <div class="text-center">
                  <UButton v-if="generationResult.status === 'completed'" color="success" variant="ghost" size="lg">
                    <Icon name="lucide:circle-check" class="w-6 h-6 mr-2" />
                    成功
                  </UButton>
                  <UButton v-else-if="generationResult.status === 'failed'" color="error" variant="ghost" size="lg">
                    <Icon name="lucide:alert-circle" class="w-6 h-6 mr-2" />
                   失败
                  </UButton>
                  <UButton v-else color="primary" variant="ghost" size="lg" loading>
                    生成中...
                  </UButton>
                </div>

                <!-- 错误信息 -->
                <div v-if="generationResult.status === 'failed'"
                  class="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
                  <p class="text-sm text-red-800 dark:text-red-300">{{ generationResult.error?.message ||'生成错误' }}
                  </p>
                </div>

                <!-- 生成的图片 -->
                <div v-if="generationResult.status === 'completed' && generationResult.result" class="space-y-4">
                 
                  <MultiFilePreview :images="generationResult.result" />
                </div>
      
              </div>
            </div>
          </div>

        </div>
 


    </div>


  </div>
</template>

<script setup lang="ts">
// 页面元数据
const { t } = useI18n()
useHead({
  title: `AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - Fast SaaS image generate`,
  meta: [
    { name: 'description', content: 'AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - fast-saas image generate demo' }
  ]
})

definePageMeta({
  middleware: 'auth',
  layout: 'nofooter'
})



// 响应式数据
const { $api } = useNuxtApp()
const route = useRoute()
const toast = useToast()
const { locale } = useI18n()

// 模板信息
const loading = ref(true)
const prompt = ref('test')
const uploadedImages = ref<{ url: string; file: File }[]>([])
const submitting = ref(false)
const showResultModal = ref(false)
const generationResult = ref<any>(null)
const taskSubmitted = ref(false)
const sessionId = ref<string | null>(null)

// 计算属性
const currentLocale = computed(() => locale.value)

// 使用异步任务 composable
const { startPolling } = useAsyncTask()



const handleUploadComplete = (result: any) => {
  console.log('上传完成:', result)
}

const handleUploadError = (error: Error) => {
  console.error('上传错误:', error)
}

const submitGeneration = async () => {
  

  submitting.value = true
  try {
    // 调用生成接口
    const genResponse = await $api.post<any>('/api/ai-image-generate-demo', {
      prompt: prompt.value,
      imageUrls: uploadedImages.value.map(img => img.url)
    })

    // 保存sessionId并设置任务已提交状态
    sessionId.value = genResponse.sessionId || genResponse.taskId
    taskSubmitted.value = true

    // 显示任务提交成功提示
    toast.add({
      title: '任务提交成功',
      color: 'success'
    })

    // 开始轮询任务状态
    const result = await startPolling(genResponse.taskId, {
      interval: 5000,
      onProgress: (taskStatus) => {
        console.log('任务进度:', taskStatus.progress)
      }
    })

    // 显示结果
    generationResult.value = {
      status: 'completed',
      result: result
    }
    showResultModal.value = true

  } catch (error: any) {
    console.error('生成失败:', error)
    generationResult.value = {
      status: 'failed',
      error: error
    }
    showResultModal.value = true
  } finally {
    submitting.value = false
  }
}

</script>

<style scoped>
/* 页面样式 */
</style>