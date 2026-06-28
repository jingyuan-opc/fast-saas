/**
 * 查询任务状态和结果API
 * GET /api/task/:id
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

    // 查询任务状态
    const taskStatus = await taskService.getTaskStatus(taskId, userId)

    if (!taskStatus) {
      return createErrorResponse(HttpStatus.NOT_FOUND, '任务不存在或已过期')
    }

    return createSuccessResponse(taskStatus, '获取任务状态成功')

  } catch (error: any) {
    logger.error('Task status API error:', error)
    return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, error.message || '服务器内部错误')
  }
})