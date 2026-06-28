/**
 * Get Billing History API
 * Clean architecture with service layer
 */

import { billingHistoryService } from '@@/server/services/billing/billing-history.service'
import { getUserFromSession } from '@@/server/utils/session'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
  try {
    // Get authenticated user
    const user = await getUserFromSession(event)

    // Get query parameters
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const size = parseInt(query.size as string) || 10

    // Use service layer to get billing history
    const billingHistory = await billingHistoryService.getUserBillingHistory(
      user.id, page, size
    )

    // Return response wrapped in ApiResponse
    return createSuccessResponse(billingHistory)

  } catch (error: any) {
    //ValidateError not record log
    if (error instanceof ValidateError) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        error.message
      )
    }
    
    logger.error('Error in billing history API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR
    )
  }
})