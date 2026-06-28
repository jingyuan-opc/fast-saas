import { defineEventHandler } from 'h3'
import { AdminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

const adminAiProviderService = new AdminAiProviderService()

// 初始化默认供应商数据
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    await adminAiProviderService.initializeDefaultProviders()
    return createSuccessResponse(null, '初始化供应商数据成功')
  } catch (error: any) {
    logger.error('初始化供应商数据失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '初始化供应商数据失败'
    )
  }
})
