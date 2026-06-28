/**
 * 获取AI会话列表
 * GET /api/ai-sessions
 */

import { z } from 'zod'
import { createSuccessResponse, createErrorResponse } from '~~/shared/types/api'
import { createFrom } from '~~/server/utils/object'
import { logger } from '~~/server/utils/logger'
import {
  getUserSessions,

} from '~~/server/services/ai-session/ai-session.service'


// 请求参数验证模式
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
  taskType: z.enum(['image_generation']).optional()
})

export default defineEventHandler(async (event) => {
  try {
    // 获取用户信息
    const user = event.context.user
    if (!user) {
      return createErrorResponse(401, 'Unauthorized')
    }

    // 验证查询参数
    const query = await getValidatedQuery(event, (data) => querySchema.parse(data))

    // 构建查询参数
    const queryParams: AiSessionQueryParams = {
      page: query.page,
      size: query.size,
      taskType: query.taskType as any,
    }

    // 查询会话列表（Service层返回标准分页格式）
    const paginatedResult = await getUserSessions(user.id, queryParams)

    return createSuccessResponse(paginatedResult)

  } catch (error: any) {
    logger.error('Failed to get AI sessions', {
      error: error.message,
      stack: error.stack
    })

    return createErrorResponse(500, 'Internal server error')
  }
})