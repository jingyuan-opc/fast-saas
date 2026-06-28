/**
 * User Login API Endpoint
 * POST /api/auth/login
 * Handles user authentication with email and password
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { authService } from '@@/server/services/auth/auth.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'
import type { AuthResponseData } from '@@/shared/types/auth'



export default defineEventHandler(async (event): Promise<ApiResponse<AuthResponseData>> => {


  try {
    // Get request body
    const body = await readBody(event)

    // Validate required fields
    if (!body.email || !body.password) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Email and password are required'
      )
    }

    // Call auth service
    const result = await authService.login(
      body.email,
      body.password,
      body.rememberMe || false
    )

    return createSuccessResponse(result, 'Login successful')

  } catch (error: any) {
    logger.error('Login failed', error)

    return createErrorResponse(
      HttpStatus.UNAUTHORIZED,
      error.message || 'Login failed'
    )
  }
})