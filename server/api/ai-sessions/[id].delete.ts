/**
 * 删除AI会话
 * DELETE /api/ai-sessions/[id]
 */

import { createSuccessResponse, createErrorResponse } from '~~/shared/types/api'
import { logger } from '~~/server/utils/logger'
import {
  deleteSession,
  getSessionById
} from '~~/server/services/ai-session/ai-session.service'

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

  

    // 删除会话（级联删除结果）
    await deleteSession(sessionId, user.id)

   

    return createSuccessResponse(null, 'Session deleted successfully')

  } catch (error: any) {
    logger.error('Failed to delete AI session', {
      error: error.message,
      stack: error.stack
    })

    // 处理会话不存在的错误
    if (error.message === 'Session not found or delete failed') {
      return createErrorResponse(404, 'Session not found')
    }

    return createErrorResponse(500, 'Internal server error')
  }
})