/**
 * Send Verification Code API
 * Sends a verification code to the user's email for email verification or password reset
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { authService } from "@@/server/services/auth/auth.service"
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'


export default defineEventHandler(async (event): Promise<ApiResponse<{ sent: boolean }>> => {
  // Only allow POST requests
  if (event.method !== 'POST') {
    return createErrorResponse(
      500,
      'Method Not Allowed'
    )
  }

  // Get request body
  const body = await readBody(event)

  // Validate required fields
  if (!body.email) {
    return createErrorResponse(
      500,
      'Email is required'
    )
  }

  try {
    // Send code using auth service
    const result = await authService.sendCode(
      body.email,
      body.type || 'register' // Default to email_verification
    )

    // Return the result wrapped in ApiResponse
    return createSuccessResponse(result, 'Verification code sent successfully')

  } catch (error: any) {
    logger.error('Send code API error:', error)

    return createErrorResponse(
      500,
      error.message || 'Failed to send verification code'
    )
  }
})
