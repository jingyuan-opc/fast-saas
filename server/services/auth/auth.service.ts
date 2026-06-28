/**
 * Authentication Service
 * Core business logic for user authentication and authorization
 * Refactored to focus only on authentication concerns
 */

import {
  hashPassword,
  verifyPassword
} from '~~/server/utils/crypto'
import {
  validate,
  registerSchema,
  loginSchema,
  emailValidateSchema,
  passwordResetCodeSchema
} from '@@/shared/utils/validation'
import { createFrom } from '~~/server/utils/object'
import type { UserSource, UserProfileResponseData } from '@@/shared/types/auth'
import { AuthResponseData } from '@@/shared/types/auth'
import { logger } from '@@/server/utils/logger'
import { userRepository } from '~~/server/services/user/user.dao'
import { tokenService } from '@@/server/services/auth/token.service'
import { redisService } from '~~/server/support/redis.service'
import { emailService } from '~~/server/support/email.service'
import { redisVerificationService } from '@@/server/services/auth/redis-verification.service'

// Create logger instance


// Login attempt tracking for security
type LoginAttempt = {
  email: string
  attempts: number
  lastAttempt: Date
  lockedUntil: Date | null
}

// Configuration for Redis-based login attempt tracking
const SECURITY_CONFIG = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 30 * 60, // 30 minutes in seconds
  ATTEMPT_WINDOW: 15 * 60, // 15 minutes window for counting attempts
  REDIS_KEY_PREFIX: 'login_attempt:',
  LOCKOUT_KEY_PREFIX: 'login_lockout:'
}

/**
 * Authentication service class
 * Implements all authentication-related business logic
 * Refactored to use repository pattern and token service
 */
export class AuthService {

  /**
   * Register a new user with verification code
   */
  async register(userData: Record<string, any> & { code?: string }): Promise<AuthResponseData> {
    // Validate input
    const validation = await validate(registerSchema as any, {
      email: userData.email,
      password: userData.password,
      nickname: userData.nickname,
      confirmPassword: userData.password
    })

    if (!validation.success) {
      throw new Error(`Validation failed: ${validation.errors?.join(', ')}`)
    }

    const { email, password, nickname } = validation.data as {
      email: string
      password: string
      nickname: string | null
    }

    // Check if user already exists
    const emailExists = await userRepository.emailExists(email)
    if (emailExists) {
      throw new Error('Email already registered')
    }

    // Require verification code
    if (!('code' in userData) || !userData.code) {
      throw new Error('Verification code is required')
    }

    // Verify and consume verification token
    const tokenValidation = await redisVerificationService.verifyAndConsumeCode(
      email,
      userData.code,
      'register',
      true
    )

    if (!tokenValidation.valid) {
      throw new Error(tokenValidation.error || 'Invalid or expired verification code')
    }

    // Hash password
    const hashedPassword = await hashPassword(password!)

    // Create user
    const user = await userRepository.create({
      email,
      password: hashedPassword,
      nickname: nickname || null,
      source: userData.source,
      platform: userData.platform ? String(userData.platform) : null,
      emailVerified: 'active',
      status: 'active',
      loginCount: 1,
      lastLoginAt: new Date(),
      createdAt: new Date()
    })

    // Generate tokens
    const tokens = tokenService.generateTokenPair(user.id, user.email, false)
    const sanitizedUser = userRepository.sanitizeForProfile(user)

    return createFrom(AuthResponseData, {
      user: sanitizedUser,
      tokens
    })
  }

  /**
   * Login user with email and password
   */
  async login(email: string, password: string, rememberMe = false): Promise<AuthResponseData> {
    // Validate input
    const validation = await validate(loginSchema, { email, password, rememberMe })

    if (!validation.success) {
      throw new Error(`Validation failed: ${validation.errors?.join(', ')}`)
    }

    const { email: validatedEmail, password: validatedPassword } = validation.data as {
      email: string
      password: string
      rememberMe: boolean
    }

    const enableAttempt = process.env.ENABLE_LOGIN_ATTEMPT_PROTECTED

    if (enableAttempt) {
      // Check login attempts before finding user
      const loginAttempt = await this.getLoginAttempt(validatedEmail)
      if (loginAttempt?.lockedUntil && loginAttempt.lockedUntil > new Date()) {
        const remainingTime = Math.ceil((loginAttempt.lockedUntil.getTime() - Date.now()) / 1000 / 60)
        throw new Error(`Account temporarily locked. Try again in ${remainingTime} minutes.`)
      }
    }

    // Find user with password
    const user = await userRepository.findByEmail(validatedEmail, { includePassword: true })
    console.log('email:',validatedEmail,user)
    if (!user) {
      if (enableAttempt) {
        await this.recordFailedLoginAttempt(validatedEmail)
      }
      throw new Error('Invalid email or password')
    }

    // Check user status
    if (user.status !== 'active') {
      throw new Error(this.getUserStatusMessage(user.status))
    }

    // Verify password
    if (!user.password || !(await verifyPassword(user.password, validatedPassword))) {
      if (enableAttempt) {
        await this.recordFailedLoginAttempt(validatedEmail)
      }
      throw new Error('Invalid email or password')
    }

    // Check if email is verified
    const isEmailVerified = user.emailVerified === 'active'
    if (!isEmailVerified) {
      throw new Error('Please verify your email address before logging in')
    }

    if (enableAttempt) {
      // Successful login - clear any existing failed attempts
      await this.clearLoginAttempts(validatedEmail)
    }

    // Update login stats
    await userRepository.updateLoginStats(user.id)

    // Generate tokens
    const tokens = tokenService.generateTokenPair(user.id, user.email, rememberMe)
    const sanitizedUser = userRepository.sanitizeForProfile(user)

    return createFrom(AuthResponseData, {
      user: sanitizedUser,
      tokens
    })
  }

  /**
   * Send verification code for email verification or password reset
   */
  async sendCode(email: string, codeType: 'register' | 'password_reset' = 'register'): Promise<{ sent: boolean }> {
    // Validate input
    const validation = await validate(emailValidateSchema, { email })
    if (!validation.success) {
      throw new Error('Invalid email address')
    }

    // Check user existence based on code type
    if (codeType === 'password_reset') {
      const user = await userRepository.findByEmail(email)
      if (!user) {
        throw new Error('This email is not associated with an account')
      }
    } else if (codeType === 'register') {
      const emailExists = await userRepository.emailExists(email)
      if (emailExists) {
        throw new Error('Email already registered')
      }
    }

    // Create verification token
    const code = await redisVerificationService.createVerificationCode(email, codeType)
    logger.info('邮箱验证码:', code)
    // Send verification code via email
    try {
      const emailResult = await emailService.sendVerificationCode({
        to: email,
        code: code,
        type: codeType,
        expiresIn: redisVerificationService.CODE_TTL_MINITUS
      })

      if (emailResult.success) {
        // logger.info(`Verification ${codeType} code sent successfully to ${email}`, {
        //   messageId: emailResult.messageId,
        //   type: codeType
        // })
      } else {
        logger.error(`Failed to send verification ${codeType} code to ${email}`, {
          error: emailResult.error
        })

        // In development, allow continuing even if email fails
        if (process.env.NODE_ENV === 'development') {
          logger.warn(`Development mode: Continuing with failed email send.`)
        } else {
          throw new Error(`Failed to send verification code: ${emailResult.error}`)
        }
      }
    } catch (error) {
      logger.error(`Error sending verification code to ${email}:`, error)

      // In development, allow continuing even if email fails
      if (process.env.NODE_ENV === 'development') {
        logger.warn(`Development mode: Continuing with failed email send. Code: ${code}`)
      } else {
        throw new Error(`Failed to send verification code: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return { sent: true }
  }

  /**
   * Verify verification code for email verification or password reset
   */
  async verifyCode(email: string, code: string, codeType: 'register' | 'password_reset' = 'register'): Promise<{ valid: boolean }> {
    // Validate inputs
    const validation = await validate(emailValidateSchema, { email })
    if (!validation.success) {
      throw new Error('Invalid email address')
    }

    // Verify and consume token
    const tokenValidation = await redisVerificationService.verifyAndConsumeCode(email, code, codeType, codeType != 'password_reset')

    if (!tokenValidation.valid) {
      throw new Error(tokenValidation.error || 'Invalid or expired verification code')
    }

    return { valid: true }
  }

  /**
   * Reset password with verification code
   */
  async resetPassword(
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> {
    // Validate input
    const validation = await validate(passwordResetCodeSchema, {
      email,
      code,
      newPassword
    })

    if (!validation.success) {
      throw new Error(validation.errors?.join(', ') || 'Invalid request data')
    }

    // Verify and consume token
    const tokenValidation = await redisVerificationService.verifyAndConsumeCode(email, code, 'password_reset', true)

    if (!tokenValidation.valid) {
      throw new Error(tokenValidation.error || 'Invalid or expired verification code')
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword)

    // Update password
    await userRepository.updateById(
      (await userRepository.findByEmail(email))!.id,
      { password: hashedPassword, lastLoginAt: new Date() }
    )

    return {
      success: true,
      message: 'Password reset successfully'
    }
  }


  /**
   * Get user status message
   */
  private getUserStatusMessage(status: string): string {
    switch (status) {
      case 'inactive':
        return 'Your account is inactive. Please contact support.'
      case 'suspended':
        return 'Your account has been suspended. Please contact support.'
      default:
        return 'Account status issue. Please contact support.'
    }
  }

  /**
   * Get login attempt info for email using Redis
   */
  private async getLoginAttempt(email: string): Promise<LoginAttempt | null> {
    try {
      // Check if account is locked
      const lockoutKey = SECURITY_CONFIG.LOCKOUT_KEY_PREFIX + email
      const lockoutValue = await redisService.get(lockoutKey)

      if (lockoutValue) {
        const lockedUntil = new Date(lockoutValue)
        if (lockedUntil > new Date()) {
          return {
            email,
            attempts: SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS,
            lastAttempt: new Date(),
            lockedUntil
          }
        } else {
          // Lockout expired, clean up
          await redisService.del(lockoutKey)
        }
      }

      // Get current attempt count
      const attemptKey = SECURITY_CONFIG.REDIS_KEY_PREFIX + email
      const attemptCount = await redisService.get(attemptKey)

      if (!attemptCount) return null

      return {
        email,
        attempts: parseInt(attemptCount),
        lastAttempt: new Date(),
        lockedUntil: null
      }
    } catch (error) {
      logger.error('Error getting login attempt from Redis:', error)
      // Fail open - allow login attempt if Redis is down
      return null
    }
  }

  /**
   * Record failed login attempt using Redis
   */
  private async recordFailedLoginAttempt(email: string): Promise<void> {
    try {
      const now = new Date()
      const attemptKey = SECURITY_CONFIG.REDIS_KEY_PREFIX + email
      const lockoutKey = SECURITY_CONFIG.LOCKOUT_KEY_PREFIX + email

      // Increment attempt counter
      const attempts = await redisService.incrWithExpiry(attemptKey, SECURITY_CONFIG.ATTEMPT_WINDOW)

      // Check if max attempts reached and apply lockout
      if (attempts >= SECURITY_CONFIG.MAX_LOGIN_ATTEMPTS) {
        const lockedUntil = new Date(now.getTime() + SECURITY_CONFIG.LOCKOUT_DURATION * 1000)
        await redisService.setWithExpiry(lockoutKey, lockedUntil.toISOString(), SECURITY_CONFIG.LOCKOUT_DURATION)

        logger.warn(`Account locked due to too many failed attempts: ${email}`)
      }
    } catch (error) {
      logger.error('Error recording failed login attempt to Redis:', error)
      // Continue execution even if Redis fails
    }
  }

  /**
   * Clear login attempts for successful login using Redis
   */
  private async clearLoginAttempts(email: string): Promise<void> {
    try {
      const attemptKey = SECURITY_CONFIG.REDIS_KEY_PREFIX + email
      const lockoutKey = SECURITY_CONFIG.LOCKOUT_KEY_PREFIX + email

      await redisService.del(attemptKey)
      await redisService.del(lockoutKey)
    } catch (error) {
      logger.error('Error clearing login attempts from Redis:', error)
      // Continue execution even if Redis fails
    }
  }
}

/**
 * Singleton instance of AuthService
 */
export const authService = new AuthService()
export default authService