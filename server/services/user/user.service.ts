/**
 * User Management Service
 * Core business logic for user profile management
 * Refactored to focus only on profile operations using repository pattern
 */

import { userRepository } from '~~/server/services/user/user.dao'
import { hashPassword, verifyPassword } from '~~/server/utils/crypto'
import { validate, profileUpdateSchema, passwordChangeSchema } from '@@/shared/utils/validation'
import type { UserUpdateInput } from '@@/shared/types/auth'
import { UserProfileResponseData } from '@@/shared/types/auth'
import { logger } from '@@/server/utils/logger'



/**
 * User service class
 * Handles user profile management operations using repository pattern
 */
export class UserService {

  /**
   * Get user profile by ID
   */
  async getProfile(userId: number): Promise<UserProfileResponseData> {
    try {
      const user = await userRepository.findById(userId)

      if (!user) {
        throw new Error('User not found')
      }

      return userRepository.sanitizeForProfile(user)
    } catch (error) {
      logger.error('Error getting user profile:', error)
      throw error
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: number, updateData: UserUpdateInput): Promise<UserProfileResponseData> {
    try {
      // Validate input
      const validation = await validate(profileUpdateSchema, updateData)

      if (!validation.success) {
        throw new Error(`Validation failed: ${validation.errors?.join(', ')}`)
      }

      const { nickname, avatar } = validation.data || {}

      // Verify user exists
      const existingUser = await userRepository.findById(userId)

      if (!existingUser) {
        throw new Error('User not found')
      }

      // Prepare update data
      const updateFields: any = {}
      if (nickname !== undefined) updateFields.nickname = nickname
      if (avatar !== undefined) updateFields.avatar = avatar

      // Update user profile
      const updatedUser = await userRepository.updateById(userId, updateFields)

      return userRepository.sanitizeForProfile(updatedUser)
    } catch (error) {
      logger.error('Error updating user profile:', error)
      throw error
    }
  }

  /**
   * Change user password
   */
  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    try {
      // Validate input
      const validation = await validate(passwordChangeSchema, {
        currentPassword,
        newPassword
      })

      if (!validation.success) {
        throw new Error(`Validation failed: ${validation.errors?.join(', ')}`)
      }

      // Get user with password
      const user = await userRepository.findById(userId, { includePassword: true })

      if (!user) {
        throw new Error('User not found')
      }

      // Verify current password
      if (!user.password || !(await verifyPassword(user.password, currentPassword))) {
        throw new Error('Current password is incorrect')
      }

      // Hash new password
      const hashedPassword = await hashPassword(newPassword)

      // Update password
      await userRepository.updateById(userId, { password: hashedPassword })
    } catch (error) {
      logger.error('Error changing user password:', error)
      throw error
    }
  }

  /**
   * Deactivate user account
   */
  async deactivateAccount(userId: number): Promise<void> {
    try {
      // Verify user exists
      const existingUser = await userRepository.findById(userId)

      if (!existingUser) {
        throw new Error('User not found')
      }

      // Deactivate account
      await userRepository.updateById(userId, { status: 'inactive' })
    } catch (error) {
      logger.error('Error deactivating user account:', error)
      throw error
    }
  }

  /**
   * Reactivate user account
   */
  async reactivateAccount(userId: number): Promise<void> {
    try {
      // Verify user exists
      const existingUser = await userRepository.findById(userId)

      if (!existingUser) {
        throw new Error('User not found')
      }

      // Reactivate account
      await userRepository.updateById(userId, { status: 'active' })
    } catch (error) {
      logger.error('Error reactivating user account:', error)
      throw error
    }
  }

  /**
   * Check if user exists by email
   */
  async userExists(email: string): Promise<boolean> {
    try {
      return await userRepository.emailExists(email)
    } catch (error) {
      logger.error('Error checking user existence:', error)
      throw error
    }
  }

  /**
   * Get user by email (for internal use)
   */
  async getUserByEmail(email: string) {
    try {
      return await userRepository.findByEmail(email)
    } catch (error) {
      logger.error('Error getting user by email:', error)
      throw error
    }
  }

  /**
   * Get user by ID (for internal use)
   */
  async getUserById(userId: number) {
    try {
      return await userRepository.findById(userId)
    } catch (error) {
      logger.error('Error getting user by ID:', error)
      throw error
    }
  }

  /**
   * Update user login statistics (for internal use)
   */
  async updateUserLoginStats(userId: number): Promise<void> {
    try {
      await userRepository.updateLoginStats(userId)
    } catch (error) {
      logger.error('Error updating user login stats:', error)
      throw error
    }
  }

  /**
   * Sanitize user object for API response (for internal use)
   */
  sanitizeUserForProfileResponse(user: any): UserProfileResponseData {
    try {
      return userRepository.sanitizeForProfile(user)
    } catch (error) {
      logger.error('Error sanitizing user profile:', error)
      throw error
    }
  }
}

/**
 * Singleton instance of UserService
 */
export const userService = new UserService()
export default userService