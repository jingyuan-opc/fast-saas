/**
 * Get Subscription Plans API
 * Returns all available subscription plans
 */

import { defineEventHandler } from 'h3'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import type { PricingPlansResponse } from '@@/shared/types/billing'
import { createSuccessResponse, createErrorResponse, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event) => {
  try {
    // 使用服务层获取所有活跃的订阅计划
    const plans = await subscriptionService.getActivePricingPlans()

    // 返回 PricingPlansResponse 格式的数据
    const response: PricingPlansResponse = {
      plans
    }

    return createSuccessResponse(response, 'Subscription plans retrieved successfully')
  } catch (error) {
    logger.error('Error fetching subscription plans:', error)
    return createErrorResponse(
      500,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to fetch subscription plans'
    )
  }
})