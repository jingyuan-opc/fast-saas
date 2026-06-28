/**
 * Reset Password API
 * Allows users to reset their password using a verification code
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { authService } from "@@/server/services/auth/auth.service"
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event): Promise<ApiResponse<{ success: boolean }>> => {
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
  if (!body.email || !body.code || !body.newPassword) {
    return createErrorResponse(
      500,
      'Email, verification code and new password are required'
    )
  }

  try {
    // Reset password using auth service
    const result = await authService.resetPassword(body.email, body.code, body.newPassword)

   // logger.info(`Password reset successful for user: ${body.email}`)

    // Return the result wrapped in ApiResponse
    return createSuccessResponse(result, 'Password reset successful')

  } catch (error: any) {
    logger.error('Password reset API error:', error)

    return createErrorResponse(
      500,
      error.message || 'Password reset failed. Please try again.'
    )
  }
})
