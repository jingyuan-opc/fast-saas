/**
 * User Registration API Endpoint
 * POST /api/auth/register
 * Handles new user registration with email verification
 * Returns unified response format: { code: number, data: any, message: string }
 */

import { authService } from "@@/server/services/auth/auth.service"
import type { ApiResponse, } from '@@/shared/types/api'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'
import type { AuthResponseData } from '@@/shared/types/auth'



export default defineEventHandler(async (event): Promise<ApiResponse<AuthResponseData>> => {


  // Get request body
  const body = await readBody(event)

  // Validate required fields
  if (!body.email || !body.password) {
    return createErrorResponse(
      500,
      'Email and password are required'
    )
  }

  try {
    // Register user using auth service
    const result = await authService.register({
      email: body.email,
      password: body.password,
      nickname: body.nickname,
      code: body.code, // verification code is required
      source: 'direct' as any,
      platform: 'web'
    })

    // Return the result wrapped in ApiResponse
    return createSuccessResponse(result, 'Registration successful')

  } catch (error: any) {
    logger.error('Registration API error:', error)

    return createErrorResponse(
      500,
      error.message || 'Registration failed. Please try again.'
    )
  }
})