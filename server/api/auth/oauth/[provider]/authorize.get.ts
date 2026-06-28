/**
 * OAuth Authorization Endpoint
 * GET /api/auth/oauth/[provider]/authorize
 * Redirects user to OAuth provider's authorization page
 */

import { defineEventHandler, getQuery, sendRedirect } from 'h3'
import { oauthService } from "@@/server/services/auth/oauth.service"
import type { ApiResponse } from '@@/shared/types/api'
import type { OAuthAuthorizeResponseData } from '@@/shared/types/auth'

import { createSuccessResponse, createErrorResponse } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

export default defineEventHandler(async (event): Promise<ApiResponse<OAuthAuthorizeResponseData>> => {
  try {
    const provider = event.context.params?.provider as 'google' | 'github'

    if (!provider || !['google', 'github'].includes(provider)) {
      return createErrorResponse(
        400,
        'Invalid OAuth provider'
      )
    }

    const query = getQuery(event)

    const state = query.state as string
  
    // Generate authorization URL
    const authUrl = oauthService.getAuthorizationUrl(provider, state)


    // This return won't be reached due to redirect
    return createSuccessResponse(
      { authorizationUrl: authUrl }
    )

  } catch (error: any) {
    logger.error('OAuth authorization error:', error as Error)

    return createErrorResponse(
      500,
      error.message || 'OAuth authorization failed'
    )
  }
})