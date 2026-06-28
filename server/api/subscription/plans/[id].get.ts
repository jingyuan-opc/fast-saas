/**
 * Get Single Pricing Plan API
 * Returns a specific pricing plan by ID
 */

import { defineEventHandler, getRouterParam } from 'h3'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import { createFrom } from '~~/server/utils/object'
import { PricingPlan as SharedPricingPlan } from '@@/shared/types/billing'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'

export default defineEventHandler(async (event) => {
  try {
    // Get route parameter
    const id = parseInt(getRouterParam(event, 'id') || '0')

    if (isNaN(id) || id <= 0) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        ErrorMessages.VALIDATION_ERROR,
        'Invalid pricing plan ID'
      )
    }

    // Get pricing plan from service layer
    const plan = await subscriptionService.getPricingPlanById(id)

    if (!plan) {
      return createErrorResponse(
        HttpStatus.NOT_FOUND,
        ErrorMessages.NOT_FOUND,
        'Pricing plan not found'
      )
    }

    // Convert database type to shared type
    const response = createFrom(SharedPricingPlan, plan)

    return createSuccessResponse(response, 'Pricing plan retrieved successfully')
  } catch (error) {
    logger.error('Error fetching pricing plan:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to fetch pricing plan'
    )
  }
})
