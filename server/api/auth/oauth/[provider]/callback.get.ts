/**
 * OAuth Callback Endpoint
 * GET /api/auth/oauth/[provider]/callback
 * Handles OAuth provider callback with authorization code
 */

import { defineEventHandler, getQuery, sendRedirect } from 'h3'
import { oauthService } from "@@/server/services/auth/oauth.service"
import type { ApiResponse } from '@@/shared/types/api'
import { createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'

export default defineEventHandler(async (event) => {
  try {
    const provider = event.context.params?.provider as 'google' | 'github'

    if (!provider || !['google', 'github'].includes(provider)) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Invalid OAuth provider'
      )
    }

    const query = getQuery(event)
    //logger.warn('OAuth callback query:', query)
    const code = query.code as string
    const error = query.error as string
    const state = query.state as string

    // Handle OAuth errors
    if (error) {
      logger.error('OAuth provider error:', error)
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        `OAuth authorization failed: ${error}`
      )
    }

    if (!code) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Missing authorization code'
      )
    }

    const siteDomain = process.env.SITE_DOMAIN
    if (!siteDomain) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        'Missing site domain'
      )
    }
    const baseUrl = process.env.NUXT_BASE_URL||''
    const siteUrl = `${siteDomain}${baseUrl}`

    // Handle the OAuth callback
    const result = await oauthService.handleOAuthCallback(provider, code, state)

    // Generate JWT tokens for the user
    const tokens = oauthService.generateTokensForOAuth(result.user)

    // Redirect to frontend authentication success page
    const redirectUrl = `${siteUrl}/auth/success?token=${encodeURIComponent(tokens.accessToken)}&refreshToken=${encodeURIComponent(tokens.refreshToken)}&provider=${provider}&expiresIn=${tokens.expiresIn}`

    await sendRedirect(event, redirectUrl, 302)

  } catch (error: any) {
    logger.error('OAuth callback error:', error)

    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || 'OAuth authentication failed'
    )
  }
})