/**
 * Token Service
 * Centralized token generation and validation operations
 * Handles JWT tokens and verification tokens
 */

import { generateAccessToken, generateRefreshToken, verifyToken } from '~~/server/utils/jwt'
import { logger } from '@@/server/utils/logger'
import type { UserProfileResponseData } from '@@/shared/types/auth'
import { userRepository } from '~~/server/services/user/user.dao'




export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface VerificationTokenData {
  token: string
  expiresAt: Date
}

export interface TokenValidationResult {
  valid: boolean
  user?: UserProfileResponseData
  error?: string
}

/**
 * Token service class
 * Centralizes all token-related operations
 */
export class TokenService {
  /**
   * Generate access and refresh token pair for user
   */
  generateTokenPair(userId: number, email: string, rememberMe = false): TokenPair {
    try {
      const { token, expiresAt } = generateAccessToken(userId.toString(), email, rememberMe)
      const refreshTokenResult = generateRefreshToken(userId.toString(), email)

      return {
        accessToken: token,
        refreshToken: refreshTokenResult.token,
        expiresIn: Math.floor((expiresAt.getTime() - Date.now()) / 1000)
      }
    } catch (error) {
      logger.error('Error generating token pair:', error)
      throw error
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string): Promise<TokenValidationResult> {
    try {
      if (!refreshToken) {
        return { valid: false, error: 'Refresh token is required' }
      }

      // Verify refresh token
      const payload = verifyToken(refreshToken)

      // Get user from database
      const user = await userRepository.findById(Number(payload.userId))

      if (!user) {
        return { valid: false, error: 'Invalid refresh token - user not found' }
      }

      if (user.status !== 'active') {
        return { valid: false, error: 'Account is not active' }
      }

      // Return new token pair and user data
      const tokenPair = this.generateTokenPair(user.id, user.email, false)
      const sanitizedUser = userRepository.sanitizeForProfile(user)

      return {
        valid: true,
        user: sanitizedUser
      }
    } catch (error) {
      logger.error('Error refreshing token:', error)
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Token refresh failed'
      }
    }
  }

  /**
   * Refresh token and return complete AuthResponseData
   */
  async refreshAuthToken(refreshToken: string) {
    const tokenValidation = await this.refreshToken(refreshToken)

    if (!tokenValidation.valid) {
      throw new Error(tokenValidation.error || 'Token refresh failed')
    }

    const tokens = this.generateTokenPair(
      tokenValidation.user!.id!,
      tokenValidation.user!.email!,
      false
    )

    return {
      user: tokenValidation.user!,
      tokens
    }
  }


  /**
   * Check if valid token exists (without consuming it) - using Redis
   */
  async hasValidToken(
    identifier: string,
    type: 'register' | 'password_reset' | 'email_change'
  ): Promise<boolean> {
    try {
      // Delegate to Redis verification service
      return await redisVerificationService.hasValidCode(identifier, type)
    } catch (error) {
      logger.error('Error checking token existence:', error)
      return false
    }
  }


}

/**
 * Singleton instance of TokenService
 */
export const tokenService = new TokenService()
export default tokenService