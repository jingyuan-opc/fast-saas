import { defineEventHandler, readBody } from 'h3'
import { adminCreditPackageService } from '~~/server/services/admin/credit-package.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 创建积分包
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取请求体
    const body = await readBody(event)
    
    // 创建积分包
    await adminCreditPackageService.createCreditPackage(body)
    
    return createSuccessResponse()
  } catch (error: any) {
    logger.error('创建积分包失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '创建积分包失败'
    )
  }
})
