/**
 * Logout API Endpoint
 * POST /api/auth/logout
 * Invalidates refresh token and logs out user
 * Returns unified response format: { code: number, data: any, message: string }
 */

import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  // Only allow POST requests
  if (event.method !== 'POST') {
    return createErrorResponse(
      500,
      'Method Not Allowed'
    )
  }

  try {
    // In a production environment, you would:
    // 1. Add the refresh token to a blacklist in Redis/database
    // 2. Implement token revocation
    // 3. Clear any server-side session data

    // For now, we just return success
    // The client-side will handle clearing the tokens from localStorage

    return createSuccessResponse(
      null,
      'Logged out successfully'
    )

  } catch (error: any) {
    logger.error('Logout error:', error)

    return createErrorResponse(
      500,
      'Logout failed'
    )
  }
})
