/**
 * Token Refresh API Endpoint
 * POST /api/auth/refresh
 * Refreshes JWT access token using refresh token
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { tokenService } from '@@/server/services/auth/token.service'
import type { ApiResponse } from '@@/shared/types/api'
import type { AuthResponseData } from '@@/shared/types/auth'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'

export default defineEventHandler(async (event): Promise<ApiResponse<AuthResponseData>> => {


  try {
    // Get request body
    const body = await readBody(event)

    if (!body.refreshToken) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Refresh token is required'
      )
    }

    const result = await tokenService.refreshAuthToken(body.refreshToken)

    return createSuccessResponse(result)
  } catch (error) {
    logger.error('Failed to refresh token', error)

    return createErrorResponse(
      HttpStatus.UNAUTHORIZED,
      'Failed to refresh token'
    )
  }
})