/**
 * Cancel Subscription API
 * Cancels the current user's active subscription
 */

import { defineEventHandler, createError, readBody } from 'h3'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event) => {
  try {
    // Require authentication
    const user = event.context.user
    if (!user) {
      throw createError({
        statusCode: HttpStatus.UNAUTHORIZED,
        statusMessage: 'Unauthorized',
        message: 'Authentication required'
      })
    }

    const userId = user.id
    const body = await readBody(event)
    const { reason } = body || {}

    // Cancel subscription through service
    const result = await subscriptionService.cancelSubscription(userId, reason)

    // Return success response
    return createSuccessResponse(result, 'Subscription canceled successfully')
  } catch (error) {
    logger.error('Error canceling subscription:', error)

    // Handle specific errors
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return createErrorResponse(
          HttpStatus.NOT_FOUND,
          'No active subscription found'
        )
      }

      if (error.message.includes('already canceled')) {
        return createErrorResponse(
          HttpStatus.BAD_REQUEST,
          ErrorMessages.VALIDATION_ERROR,
          'Subscription is already canceled'
        )
      }
    }

    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to cancel subscription'
    )
  }
})