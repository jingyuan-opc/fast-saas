import { defineEventHandler } from 'h3'
import { chatService } from '~~/server/services/chat/chat.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 获取可用的聊天模型列表
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    const models = await chatService.getAvailableModels()
    return createSuccessResponse(models)
  } catch (error: any) {
    logger.error('获取聊天模型列表失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取聊天模型列表失败'
    )
  }
})
