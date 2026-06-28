/**
 * Get User Profile API Endpoint
 * GET /api/user/profile
 * Returns current user's profile information
 * Uses global JWT middleware for authentication
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { userService } from '~~/server/services/user/user.service'
import type { ApiResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event): Promise<ApiResponse> => {
  // Only allow GET requests
  if (event.method !== 'GET') {
    return {
      code: 500,
      data: null,
      message: 'Method Not Allowed'
    }
  }

  try {
    // User is already authenticated by global middleware
    // The middleware injects user info into event.context.user
    const userId = event.context.user?.id

    if (!userId) {
      return createErrorResponse(
        HttpStatus.UNAUTHORIZED,
        'Unauthorized'
      )
    }

    // Get user profile using user service
    const result = await userService.getProfile(userId)

    // Return the result from user service (already in unified format)
    return createSuccessResponse(result)

  } catch (error: any) {
    logger.error('Get profile API error:', error)

    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Failed to fetch user profile'
    )
  }
})