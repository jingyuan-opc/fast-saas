import { defineEventHandler, getQuery, readBody } from 'h3'
import { adminPricingPlanService } from '~~/server/services/admin/pricing-plan.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 获取定价计划列表
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取查询参数
    const query = getQuery(event)
    
    // 构建查询参数
    const params = {
      isActive: query.isActive as 'active' | 'inactive' | undefined,
      keyword: query.keyword as string | undefined
    }
    
    // 获取定价计划列表
    const plans = await adminPricingPlanService.getPricingPlans(params)
    
    return createSuccessResponse(plans, '获取定价计划列表成功')
  } catch (error: any) {
    logger.error('获取定价计划列表失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取定价计划列表失败'
    )
  }
})
