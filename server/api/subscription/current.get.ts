/**
 * Get Current Subscription API
 * Returns the current user's active subscription information
 */

import { defineEventHandler, createError } from 'h3'
import { subscriptionService } from '@@/server/services/billing/subscription.service'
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

    // Get current subscription with usage from service
    const currentSubscription = await subscriptionService.getCurrentSubscriptionWithUsage(userId)

    // Return success response
    return createSuccessResponse(currentSubscription, 'Current subscription retrieved successfully')
  } catch (error) {
    logger.error('Error fetching current subscription:', error)

    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to fetch current subscription'
    )
  }
})