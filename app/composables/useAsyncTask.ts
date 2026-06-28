/**
 * 异步任务 Composable
 * 提供任务提交、状态查询、轮询等功能
 */

import { TaskStatus,TaskStatusResponse } from '@@/shared/types/task'



interface TaskPollingOptions {
  interval?: number // 轮询间隔（毫秒），默认 2000
  maxAttempts?: number // 最大轮询次数，默认不限制
  timeout?: number // 超时时间（毫秒），默认不限制
  onProgress?: (taskStatus: any) => void
  onError?: (error: any) => void
  onCancel?: () => void
}

interface UseAsyncTaskReturn {
  // 轮询管理
  startPolling: (taskId: string|number, options?: TaskPollingOptions) => Promise<any>
  stopPolling: () => void

  // 任务操作
  cancelTask: (taskId: string|number) => Promise<boolean>
  retryTask: (taskId: string|number) => Promise<{ taskId: string; success: boolean; error?: string }>

  // 状态
  isPolling: Ref<boolean>
  currentTaskId: Ref<string | null>
  taskStatus: Ref<any>
  error: Ref<string | null>
}

export function useAsyncTask(): UseAsyncTaskReturn {
  const { $api } = useNuxtApp()

  // 状态管理
  const isPolling = ref(false)
  const currentTaskId = ref<string | null>(null)
  const taskStatus = ref<any>(null)
  const error = ref<string | null>(null)

  // 轮询控制
  let pollingTimer: NodeJS.Timeout | null = null
  let pollingAttempts = 0
  let pollingStartTime = 0
  let pollingOptions: TaskPollingOptions = {}

  
  /**
   * 查询任务状态
   */
  const getTaskStatus = async (taskId: string): Promise<TaskStatusResponse> => {
    try {
      const response = await $api.get<TaskStatusResponse>(`/api/task/${taskId}`)
      return response
    } catch (err: any) {
      throw new Error(err.message || '获取任务状态失败')
    }
  }

  /**
   * 轮询任务状态
   */
  const startPolling = (taskId: string, options: TaskPollingOptions = {}): Promise<any> => {
    return new Promise((resolve, reject) => {
      // 清理之前的轮询
      stopPolling()

      // 设置状态
      isPolling.value = true
      currentTaskId.value = taskId
      pollingAttempts = 0
      pollingStartTime = Date.now()
      pollingOptions = {
        interval: 2000,
        maxAttempts: Infinity,
        timeout: Infinity,
        ...options
      }

      // 轮询函数
      const poll = async () => {
        try {
          pollingAttempts++

        

          // 检查最大尝试次数
          if (pollingAttempts > pollingOptions.maxAttempts!) {
            stopPolling()
            pollingOptions.onError?.(new Error('轮询次数超限'))
            reject(new Error('轮询次数超限'))
            return
          }

          // 获取任务状态
          const status = await getTaskStatus(taskId)
          taskStatus.value = status

          // 调用进度回调
          pollingOptions.onProgress?.(status)

          // 检查任务是否完成
          if (status.status === TaskStatus.COMPLETED) {
            stopPolling()
            resolve(status.finallyResult)
            return
          }

          // 检查任务是否失败
          if (status.status === TaskStatus.FAILED) {
            stopPolling()
            const error = status.errorMessage?.message || '任务执行失败'
            pollingOptions.onError?.(new Error(error))
            reject(new Error(error))
            return
          }

          // 检查任务是否被取消
          if (status.status === TaskStatus.CANCELLED) {
            stopPolling()
            pollingOptions.onCancel?.()
            reject(new Error('任务已取消'))
            return
          }

          // 继续轮询
          pollingTimer = setTimeout(poll, pollingOptions.interval!)

        } catch (err: any) {
          stopPolling()
          error.value = err.message
          pollingOptions.onError?.(err)
          reject(err)
        }
      }

      // 开始轮询
      poll()
    })
  }

  /**
   * 停止轮询
   */
  const stopPolling = () => {
    if (pollingTimer) {
      clearTimeout(pollingTimer)
      pollingTimer = null
    }

    isPolling.value = false
    currentTaskId.value = null
  }

  /**
   * 取消任务
   */
  const cancelTask = async (taskId: string): Promise<boolean> => {
   
    

     let cancelled= await $api.post(`/api/task/${taskId}/cancel`)
        // 如果正在轮询这个任务，先停止轮询
      if (cancelled && currentTaskId.value === taskId) {
        stopPolling()
      }
      return cancelled

  }

  /**
   * 重试任务
   */
  const retryTask = async (taskId: string): Promise<{ taskId: string; success: boolean; error?: string }> => {
    try {
      error.value = null

      const response = await $api.post<{ taskId: string }>(`/api/task/${taskId}/retry`)
      return {
        taskId: response.taskId,
        success: true
      }
    } catch (err: any) {
      const errorMessage = err.message || '重试任务失败'
      error.value = errorMessage

      return {
        taskId: '',
        success: false,
        error: errorMessage
      }
    }
  }

  // 组件卸载时清理轮询
  onUnmounted(() => {
    stopPolling()
  })

  return {
    startPolling,
    stopPolling,
    cancelTask,
    retryTask,
    isPolling,
    currentTaskId,
    taskStatus,
    error
  }
}