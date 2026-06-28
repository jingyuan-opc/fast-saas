/**
 * 重试异步任务API
 * POST /api/task/:id/retry
 */

import { taskService } from '@@/server/services/task/task.service'
import { logger } from '@@/server/utils/logger'
import { createSuccessResponse, createErrorResponse } from '@@/shared/types/api'



export default defineEventHandler(async (event) => {
  try {
    // 获取任务ID
    const taskIdParam = getRouterParam(event, 'id')
    if (!taskIdParam) {
      return createErrorResponse(400, '任务ID不能为空')
    }

    // 转换为数字ID
    const taskId = parseInt(taskIdParam, 10)
    if (isNaN(taskId)) {
      return createErrorResponse(400, '任务ID格式错误')
    }

    // 获取登录用户信息（从中间件注入）
    const userId = event.context.user?.id
    if (!userId) {
      return createErrorResponse(401, '用户未登录')
    }

    //logger.info('重试异步任务', { taskId, userId })

    // 重试任务
    await taskService.retryTask(taskId, userId)

    //logger.info('异步任务重试成功', { originalTaskId: taskId })

    return createSuccessResponse({
      taskId: taskId
    }, '任务重试成功')

  } catch (error: any) {
    logger.error('重试异步任务失败', error)
    return createErrorResponse(500, error.message || '重试任务失败')
  }
})