import { defineEventHandler } from 'h3'
import { chatService } from '~~/server/services/chat/chat.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 获取可用的供应商列表（按供应商分组，包含各自的模型）
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    const providers = await chatService.getAvailableProviders()
    return createSuccessResponse(providers)
  } catch (error: any) {
    logger.error('获取供应商列表失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取供应商列表失败'
    )
  }
})
