/**
 * Get Credit Packages API
 * Returns all available credit packages for purchase
 */

import { defineEventHandler } from 'h3'
import { creditService } from '~~/server/services/billing/credit.service'
import type { CreditPackagesResponse } from '@@/shared/types/billing'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event) => {
  try {
    // Get active credit packages from service layer
    const packages = await creditService.getActiveCreditPackages()

    // Return CreditPackagesResponse format
    const response: CreditPackagesResponse = {
      packages
    }

    return createSuccessResponse(response, 'Credit packages retrieved successfully')
  } catch (error) {
    logger.error('Error fetching credit packages:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to fetch credit packages'
    )
  }
})