/**
 * Verify Code API
 * Verifies a verification code sent to the user's email for email verification or password reset
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { authService } from "@@/server/services/auth/auth.service"
import { createErrorResponse, createSuccessResponse, type ApiResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event) => {
  // Only allow POST requests
  if (event.method !== 'POST') {
    return createErrorResponse(405, 'Method Not Allowed')
  }

  // Get request body
  const body = await readBody(event)

  // Validate required fields
  if (!body?.email || !body?.code || !body?.type) {
    return createErrorResponse(400, 'Email, code, and type are required')
  }



  try {
    // Verify code using auth service
    const result = await authService.verifyCode(
      body.email,
      body.code,
      body.type
    )

    // Return the result wrapped in ApiResponse
    return createSuccessResponse(result, 'Verification successful')

  } catch (error: any) {
    logger.error('Verify code API error:', error)
    return createErrorResponse(400, error.message || 'Invalid or expired verification code')
  }
})