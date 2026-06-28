/**
 * Get Payment Status API
 * Returns payment order status for polling
 * Clean architecture with service layer
 */

import { paymentStatusService } from '@@/server/services/billing/payment-status.service'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
  try {
    // Get orderNo from query parameter
    const orderNo = getQuery(event).orderNo as string

    if (!orderNo) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Order number is required'
      )
    }

    // Use service layer to get payment status
    const paymentStatus = await paymentStatusService.getPaymentStatus(orderNo)

    // Return response wrapped in ApiResponse
    return createSuccessResponse(paymentStatus)

  } catch (error: any) {
    // ValidateError not record log
    if (error instanceof ValidateError) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        error.message
      )
    }

    logger.error('Error in payment status API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message||ErrorMessages.INTERNAL_ERROR
    )
  }
})
