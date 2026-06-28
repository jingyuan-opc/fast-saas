import { defineEventHandler, getRouterParam } from 'h3'
import { adminCreditPackageService } from '~~/server/services/admin/credit-package.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 删除积分包
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取路由参数
    const id = parseInt(getRouterParam(event, 'id') || '0')
    
    if (isNaN(id) || id <= 0) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        '无效的积分包ID'
      )
    }
    
    // 删除积分包
    await adminCreditPackageService.deleteCreditPackage(id)
    
    
    
    return createSuccessResponse(null, '删除积分包成功')
  } catch (error: any) {
    logger.error('删除积分包失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '删除积分包失败'
    )
  }
})
