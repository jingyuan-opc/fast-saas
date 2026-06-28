/**
 * 创建订阅结账会话API
 * 处理订阅购买请求，返回Creem支付结账URL
 */

import { defineEventHandler, readBody } from 'h3'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import type { CreateSubscriptionCheckoutRequest } from '@@/shared/types/billing'
import { createErrorResponse, createSuccessResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event) => {
  try {
    // 获取当前用户ID（从中间件设置）
    const userId = event.context.user?.id

    if (!userId) {
      return createErrorResponse(
        500,
        ErrorMessages.INVALID_TOKEN,
        'User authentication required'
      )
    }

    // 解析请求体
    const body = await readBody(event)
    const { planId, provider, plat } = body as CreateSubscriptionCheckoutRequest

    // 验证请求参数
    if (!planId) {
      return createErrorResponse(
        500,
        ErrorMessages.VALIDATION_ERROR,
        'Plan ID is required'
      )
    }

    // if (!successUrl) {
    //   return createErrorResponse(
    //     500,
    //     ErrorMessages.VALIDATION_ERROR,
    //     'Success URL is required'
    //   )
    // }



    // 调用订阅服务创建结账会话
    const result = await subscriptionService.createSubscriptionCheckout(
      userId,
      planId,
      provider,
      plat
    )

    return createSuccessResponse(result)

  } catch (error) {
    logger.error('Error in subscription checkout API:', error)

    return createErrorResponse(
      400,
      error.message || 'Failed to process subscription checkout'
      
    )
  }
})