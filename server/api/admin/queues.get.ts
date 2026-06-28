import { queueManager } from '~~/server/support/task/queue/queue-manager'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取所有队列状态
    const queueStatuses = await queueManager.getQueueStatus()
    
    // 获取所有workers信息
    const workers = queueManager['workers']
    
    // 扩展队列状态，添加worker信息
    const result = queueStatuses.map(status => {
      const worker = workers.get(status.name)
      const workerInfo = worker ? {
        concurrency: worker.opts.concurrency || 0,
        activeJobs: status.active || 0,
        utilization: status.active ? Math.min(100, (status.active / (worker.opts.concurrency || 1)) * 100) : 0
      } : null
      
      return {
        ...status,
        worker: workerInfo
      }
    })
    
    return createSuccessResponse(result, '获取队列状态成功')
  } catch (error: any) {
    logger.error('获取队列状态失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取队列状态失败'
    )
  }
})
