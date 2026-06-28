import { defineEventHandler, readBody } from 'h3'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import { createErrorResponse, createSuccessResponse, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



// export default defineEventHandler(async (event) => {
//   try {
//     // 获取用户ID
//     const userId = event.context.auth?.userId || event.context.user?.id
//     if (!userId) {
//       return createErrorResponse(
//         401,
//         ErrorMessages.INVALID_TOKEN,
//         '用户未认证'
//       )
//     }

//     // 获取请求体
//     const body = await readBody(event)
//     const { planId, prorationMode } = body

//     if (!planId) {
//       return createErrorResponse(
//         400,
//         ErrorMessages.VALIDATION_ERROR,
//         '缺少必需的参数: planId'
//       )
//     }

//     // 更改订阅计划
//     await subscriptionService.changeSubscriptionPlan(userId, planId, prorationMode)

//     return createSuccessResponse(
//       { success: true },
//       '订阅计划更改成功，将在下个计费周期生效'
//     )
//   } catch (error: any) {
//     logger.error('更改订阅计划失败:', error)

//     return createErrorResponse(
//       error.statusCode || 500,
//       ErrorMessages.INTERNAL_ERROR,
//       error.statusMessage || '更改订阅计划失败'
//     )
//   }
// })