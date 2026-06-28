import { defineEventHandler, getRouterParam } from 'h3'
import { adminPricingPlanService } from '~~/server/services/admin/pricing-plan.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 删除定价计划
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取路由参数
    const id = parseInt(getRouterParam(event, 'id') || '0')
    
    if (isNaN(id) || id <= 0) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        '无效的定价计划ID'
      )
    }
    
    // 删除定价计划
   await adminPricingPlanService.deletePricingPlan(id)
    
   
    
    return createSuccessResponse(null, '删除定价计划成功')
  } catch (error: any) {
    logger.error('删除定价计划失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '删除定价计划失败'
    )
  }
})
