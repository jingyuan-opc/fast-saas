import { defineEventHandler } from 'h3'
import { chatService } from '~~/server/services/chat/chat.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'

// 清除会话历史（使用用户 ID）
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取用户信息
    const user = event.context.user
    if (!user) {
      return createErrorResponse(HttpStatus.UNAUTHORIZED, '用户未登录')
    }

    chatService.clearSession(user.id)

    return createSuccessResponse(null, '会话历史已清除')
  } catch (error: any) {
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '清除会话失败'
    )
  }
})
