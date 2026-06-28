/**
 * 取消任务API
 * POST /api/task/:id/cancel
 */

import { taskService } from '@@/server/services/task/task.service'
import { logger } from '@@/server/utils/logger'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'



export default defineEventHandler(async (event) => {
  try {
    // 获取任务ID
    const taskIdParam = getRouterParam(event, 'id')
    if (!taskIdParam) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '任务ID不能为空')
    }

    // 转换为数字ID
    const taskId = parseInt(taskIdParam, 10)
    if (isNaN(taskId)) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '任务ID格式错误')
    }

    // 获取登录用户信息（从中间件注入）
    const userId = event.context.user?.id
    if (!userId) {
      return createErrorResponse(HttpStatus.UNAUTHORIZED, '用户未登录')
    }

    // 尝试取消任务
    const cancelled = await taskService.cancelTask(taskId, userId)


    return createSuccessResponse(cancelled, '任务取消成功')

  } catch (error: any) {
    logger.error('Task cancel API error:', error)
    return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, error.message || '服务器内部错误')
  }
})