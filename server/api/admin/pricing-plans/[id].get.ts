import { defineEventHandler, getRouterParam } from 'h3'
import { adminPricingPlanService } from '~~/server/services/admin/pricing-plan.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 获取单个定价计划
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
    
    // 获取定价计划
    const plan = await adminPricingPlanService.getPricingPlanById(id)
    
    if (!plan) {
      return createErrorResponse(
        HttpStatus.NOT_FOUND,
        '定价计划不存在'
      )
    }
    
    return createSuccessResponse(plan, '获取定价计划成功')
  } catch (error: any) {
    logger.error('获取定价计划失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '获取定价计划失败'
    )
  }
})
