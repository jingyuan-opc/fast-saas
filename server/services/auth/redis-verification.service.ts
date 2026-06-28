/**
 * Redis Verification Service
 * Replaces database-based verification tokens with Redis implementation
 * Handles email verification codes with expiration and rate limiting
 */

import { redisService } from '@@/server/support/redis.service'
import { generateVerificationToken as cryptoGenerateVerificationToken } from '~~/server/utils/crypto'
import { logger } from '@@/server/utils/logger'



export interface VerificationCodeData {
  code: string
  expiresAt: Date
}

/**
 * Redis-based verification service
 * Manages verification codes for email verification, password reset, etc.
 */
export class RedisVerificationService {
  public readonly CODE_TTL_MINITUS = 3
  private readonly CODE_TTL_SECONDS = this.CODE_TTL_MINITUS * 60 // 1 minutes

  private readonly MAX_ATTEMPTS = 5 // Maximum verification attempts

  /**
   * Redis key patterns
   */
  private getVerificationKey(identifier: string, type: string): string {
    return `verifyCode:${type}:${identifier}`
  }

  private getRateLimitKey(identifier: string, type: string): string {
    return `verifyCode:rate_limit:${type}:${identifier}`
  }

  private getAttemptsKey(identifier: string, type: string): string {
    return `verifyCode:attempts:${type}:${identifier}`
  }

  /**
   * Create and store verification code in Redis
   */
  async createVerificationCode(
    identifier: string,
    type: 'register' | 'password_reset' | 'email_change'
  ): Promise<string> {
    try {
      // Store in Redis with expiration
      const limitKey = this.getRateLimitKey(identifier, type)
      const isRateLimited = await redisService.exists(limitKey)

      if (isRateLimited) {
        throw new Error('Please wait before requesting another verification code')
      }

      // Generate verification code
      const code = cryptoGenerateVerificationToken()

      const verificationKey = this.getVerificationKey(identifier, type)

      await redisService.setWithExpiry(limitKey, "1", 60)

      await redisService.setWithExpiry(verificationKey, code, this.CODE_TTL_SECONDS)


      // Reset attempts counter
      const attemptsKey = this.getAttemptsKey(identifier, type)
      await redisService.del(attemptsKey)

     // logger.info(`Verification code created for ${type}:${identifier}`)

      return code
    } catch (error) {
      logger.error('Error creating verification code:', error)
      throw error
    }
  }

  /**
   * Verify and consume verification code
   */
  async verifyAndConsumeCode(
    identifier: string,
    code: string,
    type: 'register' | 'password_reset', delToken: boolean = true
  ): Promise<{ valid: boolean; error?: string }> {
    try {
      // Check attempts limit
      const attemptsKey = this.getAttemptsKey(identifier, type)
      const currentAttempts = parseInt(await redisService.get(attemptsKey) || '0')

      if (currentAttempts >= this.MAX_ATTEMPTS) {
        return { valid: false, error: 'Too many verification attempts. Please request a new code.' }
      }

      // Get stored code
      const verificationKey = this.getVerificationKey(identifier, type)
      const storedCode = await redisService.get(verificationKey)

      if (!storedCode) {
        // Increment attempts
        await redisService.incrWithExpiry(attemptsKey, this.CODE_TTL_SECONDS)
        return { valid: false, error: 'Invalid or expired verification code' }
      }

      // Verify code
      if (storedCode.toLocaleLowerCase() !== code.toLocaleLowerCase()) {
        // Increment attempts
        await redisService.incrWithExpiry(attemptsKey, this.CODE_TTL_SECONDS)
        return { valid: false, error: 'Invalid verification code' }
      }

      if (delToken === true) {
        // Code is valid - consume it
        const limitKey = this.getRateLimitKey(identifier, type)
        await redisService.del(limitKey)
        await redisService.del(verificationKey)
        await redisService.del(attemptsKey)
      }

     // logger.info(`Verification code verified and consumed for ${type}:${identifier}`)

      return { valid: true }
    } catch (error) {
      logger.error('Error verifying code:', error)
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Code verification failed'
      }
    }
  }

  /**
   * Check if valid verification code exists (without consuming it)
   */
  async hasValidCode(
    identifier: string,
    type: 'register' | 'password_reset' | 'email_change'
  ): Promise<boolean> {
    try {
      const verificationKey = this.getVerificationKey(identifier, type)
      return await redisService.exists(verificationKey)
    } catch (error) {
      logger.error('Error checking code existence:', error)
      return false
    }
  }


  /**
   * Check if user is rate limited for sending codes
   */
  async isRateLimited(
    identifier: string,
    type: 'register' | 'password_reset' | 'email_change'
  ): Promise<boolean> {
    try {
      const rateLimitKey = this.getRateLimitKey(identifier, type)
      return await redisService.exists(rateLimitKey)
    } catch (error) {
      logger.error('Error checking rate limit:', error)
      return false // Allow request if check fails
    }
  }

  /**
   * Get remaining attempts for verification
   */
  async getRemainingAttempts(
    identifier: string,
    type: 'register' | 'password_reset'
  ): Promise<number> {
    try {
      const attemptsKey = this.getAttemptsKey(identifier, type)
      const currentAttempts = parseInt(await redisService.get(attemptsKey) || '0')
      return Math.max(0, this.MAX_ATTEMPTS - currentAttempts)
    } catch (error) {
      logger.error('Error getting remaining attempts:', error)
      return this.MAX_ATTEMPTS
    }
  }
}

/**
 * Singleton instance of RedisVerificationService
 */
export const redisVerificationService = new RedisVerificationService()
export default redisVerificationService