import { defineEventHandler, readBody } from 'h3'
import { adminPricingPlanService } from '~~/server/services/admin/pricing-plan.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

// 创建定价计划
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    // 获取请求体
    const body = await readBody(event)
    
    // 创建定价计划
    await adminPricingPlanService.createPricingPlan(body)
    
    return createSuccessResponse()
  } catch (error: any) {
    logger.error('创建定价计划失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '创建定价计划失败'
    )
  }
})
