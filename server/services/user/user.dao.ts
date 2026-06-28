/**
 * User Repository
 * Centralized database operations for user entities
 * Provides consistent query patterns and eliminates code duplication
 */

import { db } from '~~/server/database/client'
import { users, oauthBind } from '~~/server/database/schema/schema'
import { eq, and, sql, gt } from 'drizzle-orm'
// import type { UserProfileResponseData as UserProfileResponseDataDao } from '@@/shared/types/auth'
import { UserProfileResponseData } from '@@/shared/types/auth'
import { createFrom } from '~~/server/utils/object'
import { logger } from '@@/server/utils/logger'



export type UserSelectFields = typeof users.$inferSelect
export type UserInsertFields = typeof users.$inferInsert
export type OAuthBindSelectFields = typeof oauthBind.$inferSelect
export type OAuthBindInsertFields = typeof oauthBind.$inferInsert

export interface UserLookupOptions {
  includePassword?: boolean
  includeStatus?: boolean
  includeLoginStats?: boolean
}

/**
 * User repository class
 * Centralizes all database operations for users and oauth bindings
 */
export class UserRepository {
  /**
   * Default user fields for profile responses
   */
  private readonly profileFields = {
    id: users.id,
    email: users.email,
    nickname: users.nickname,
    avatar: users.avatar,
    emailVerified: users.emailVerified,
    source: users.source,
    platform: users.platform,
    lastLoginAt: users.lastLoginAt,
    loginCount: users.loginCount,
    status: users.status,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt
  }

  /**
   * User fields for authentication (includes password)
   */
  private readonly authFields = {
    ...this.profileFields,
    password: users.password
  }

  /**
   * Find user by ID
   */
  async findById(
    id: number,
    options: UserLookupOptions = {}
  ): Promise<UserSelectFields | null> {
    try {
      const fields = options.includePassword
        ? this.authFields
        : this.profileFields

      const results = await db
        .select(fields)
        .from(users)
        .where(eq(users.id, id))
        .limit(1)

      return results[0] || null
    } catch (error) {
      logger.error('Error finding user by ID:', error)
      throw error
    }
  }

  /**
   * Find user by email
   */
  async findByEmail(
    email: string,
    options: UserLookupOptions = {}
  ): Promise<UserSelectFields | null> {
    try {
      const fields = options.includePassword
        ? this.authFields
        : this.profileFields

      const results = await db
        .select(fields)
        .from(users)
        .where(eq(users.email, email))
        .limit(1)

      return results[0] || null
    } catch (error) {
      logger.error('Error finding user by email:', error)
      throw error
    }
  }

  /**
   * Create a new user
   */
  async create(userData: UserInsertFields): Promise<UserSelectFields> {
    try {
      await db.insert(users).values(userData)

      const results = await db
        .select(this.profileFields)
        .from(users)
        .where(eq(users.email, userData.email))
        .limit(1)

      const user = results[0]
      if (!user) {
        throw new Error('User not found after creation')
      }

      return user
    } catch (error) {
      logger.error('Error creating user:', error)
      throw error
    }
  }

  /**
   * Update user by ID
   */
  async updateById(id: number, updateData: Partial<UserInsertFields>): Promise<UserSelectFields> {
    try {
      await db
        .update(users)
        .set({ ...updateData, updatedAt: new Date() })
        .where(eq(users.id, id))

      const results = await db
        .select(this.profileFields)
        .from(users)
        .where(eq(users.id, id))
        .limit(1)

      const user = results[0]
      if (!user) {
        throw new Error('User not found after update')
      }

      return user
    } catch (error) {
      logger.error('Error updating user:', error)
      throw error
    }
  }

  /**
   * Update user login statistics
   */
  async updateLoginStats(id: number): Promise<void> {
    try {
      await db
        .update(users)
        .set({
          lastLoginAt: new Date(),
          loginCount: sql`${users.loginCount} + 1`
        })
        .where(eq(users.id, id))
    } catch (error) {
      logger.error('Error updating login stats:', error)
      throw error
    }
  }

  /**
   * Find OAuth binding by provider and provider account ID
   */
  async findOAuthBinding(
    provider: string,
    providerAccountId: string
  ): Promise<OAuthBindSelectFields | null> {
    try {
      const results = await db
        .select()
        .from(oauthBind)
        .where(
          and(
            eq(oauthBind.provider, provider),
            eq(oauthBind.providerAccountId, providerAccountId)
          )
        )
        .limit(1)

      return results[0] || null
    } catch (error) {
      logger.error('Error finding OAuth binding:', error)
      throw error
    }
  }

  /**
   * Create OAuth binding
   */
  async createOAuthBinding(data: OAuthBindInsertFields): Promise<OAuthBindSelectFields> {
    try {
      await db.insert(oauthBind).values(data)

      const results = await db
        .select()
        .from(oauthBind)
        .where(
          and(
            eq(oauthBind.userId, data.userId),
            eq(oauthBind.provider, data.provider),
            eq(oauthBind.providerAccountId, data.providerAccountId)
          )
        )
        .limit(1)

      const binding = results[0]
      if (!binding) {
        throw new Error('OAuth binding not found after creation')
      }

      return binding
    } catch (error) {
      logger.error('Error creating OAuth binding:', error)
      throw error
    }
  }

  /**
   * Check if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    try {
      const results = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1)

      return results.length > 0
    } catch (error) {
      logger.error('Error checking email existence:', error)
      throw error
    }
  }

  /**
   * Convert user data to profile response format
   */
  sanitizeForProfile(user: UserSelectFields): UserProfileResponseData {
    if (!user) {
      throw new Error('User not found')
    }

    return createFrom(UserProfileResponseData, {
      ...user,
      createdAt: user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : user.createdAt,
      lastLoginAt: user.lastLoginAt instanceof Date
        ? user.lastLoginAt.toISOString()
        : user.lastLoginAt,
      updatedAt: user.updatedAt instanceof Date
        ? user.updatedAt.toISOString()
        : user.updatedAt
    })
  }
}

/**
 * Singleton instance of UserRepository
 */
export const userRepository = new UserRepository()
export default userRepository