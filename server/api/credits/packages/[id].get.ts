/**
 * Get Single Credit Package API
 * Returns a specific credit package by ID
 */

import { defineEventHandler, getRouterParam } from 'h3'
import { creditService } from '~~/server/services/billing/credit.service'
import { createFrom } from '~~/server/utils/object'
import { CreditPackage as SharedCreditPackage } from '@@/shared/types/billing'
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
        'Invalid credit package ID'
      )
    }

    // Get credit package from service layer
    const pkg = await creditService.getCreditPackageById(id)

    if (!pkg) {
      return createErrorResponse(
        HttpStatus.NOT_FOUND,
        ErrorMessages.NOT_FOUND,
        'Credit package not found'
      )
    }

    // Convert database type to shared type
    const response = createFrom(SharedCreditPackage, pkg)

    return createSuccessResponse(response, 'Credit package retrieved successfully')
  } catch (error) {
    logger.error('Error fetching credit package:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR,
      'Failed to fetch credit package'
    )
  }
})
