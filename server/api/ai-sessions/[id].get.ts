/**
 * 获取AI会话详情
 * GET /api/ai-sessions/[id]
 */

import { z } from 'zod'
import { createSuccessResponse, createErrorResponse } from '~~/shared/types/api'
import { createFrom } from '~~/server/utils/object'
import { logger } from '~~/server/utils/logger'
import {
  getSessionById,

} from '~~/server/services/ai-session/ai-session.service'


// 查询参数验证模式
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  resultType: z.enum(['image', 'video', 'text', 'audio']).optional(),
  taskId: z.string().optional()
})

export default defineEventHandler(async (event) => {
  try {
    // 获取用户信息
    const user = event.context.user
    if (!user) {
      return createErrorResponse(401, 'Unauthorized')
    }

    // 获取会话ID
    const sessionId = parseInt(getRouterParam(event, 'id')!)
    if (isNaN(sessionId)) {
      return createErrorResponse(400, 'Invalid session ID')
    }

  
    // 获取会话详情
    const session = await getSessionById(sessionId, user.id)
    if (!session) {
      return createErrorResponse(404, 'Session not found')
    }

   
    return createSuccessResponse(session)

  } catch (error: any) {
    logger.error('Failed to get AI session detail', {
      error: error.message,
      stack: error.stack
    })

    return createErrorResponse(500, 'Internal server error')
  }
})