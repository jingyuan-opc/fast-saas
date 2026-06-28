import { defineEventHandler, getQuery } from 'h3'
import { adminCreditPackageService } from '~~/server/services/admin/credit-package.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 获取积分包列表
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取查询参数
    const query = getQuery(event)
    
    // 构建查询参数
    const params = {
      isActive: query.isActive as 'active' | 'inactive' | undefined,
      keyword: query.keyword as string | undefined
    }
    
    // 获取积分包列表
    const packages = await adminCreditPackageService.getCreditPackages(params)
    
    return createSuccessResponse(packages, '获取积分包列表成功')
  } catch (error: any) {
    logger.error('获取积分包列表失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取积分包列表失败'
    )
  }
})
