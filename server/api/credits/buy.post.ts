/** 购买积分包API
 * 处理积分包购买请求，返回支付结账URL
 * 支持PC端和移动端支付
 */

import { defineEventHandler, readBody } from 'h3'
import { z } from 'zod'
import { creditService } from '@@/server/services/billing/credit.service'
import { createErrorResponse, createSuccessResponse, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'

// 请求参数验证schema
const checkoutSchema = z.object({
  packageId: z.number().positive('Package ID must be a positive number'),
  provider: z.string().min(1, 'Provider is required'),
  plat: z.enum(['pc', 'h5', 'mobile'], {
    errorMap: () => ({ message: 'Platform must be one of: pc, h5, mobile' })
  }).optional()
})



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

    // 解析并验证请求体
    const body = await readBody(event)

    // 使用Zod进行参数验证
    const validationResult = checkoutSchema.safeParse(body)
    if (!validationResult.success) {
      const errors = validationResult.error.issues.map(e => e.message).join(', ')
      return createErrorResponse(
        500,
        ErrorMessages.VALIDATION_ERROR,
        `Validation error: ${errors}`
      )
    }

    const { packageId, provider, plat } = validationResult.data

    // 调用积分服务创建结账会话
    const result = await creditService.createCreditPackageCheckout(
      userId,
      packageId,
      provider,
      plat
    )

    return createSuccessResponse(result, 'Credit package checkout created successfully')

  } catch (error: unknown) {
    logger.error('Error in credit package checkout API:', error)

    // 处理特定错误
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'

    if (errorMessage.includes('not found')) {
      return createErrorResponse(
        500,
        ErrorMessages.NOT_FOUND,
        errorMessage
      )
    }

    if (errorMessage.includes('not available') || errorMessage.includes('configuration error')) {
      return createErrorResponse(
        500,
        ErrorMessages.VALIDATION_ERROR,
        errorMessage
      )
    }

    return createErrorResponse(
      500,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to process credit package checkout'
    )
  }
})