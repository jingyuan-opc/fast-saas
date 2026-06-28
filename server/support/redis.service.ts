/**
 * Redis Service
 * Provides Redis client with connection pooling and error handling
 * Used for caching, session management, and rate limiting
 */

import Redis from 'ioredis'
import { logger } from '@@/server/utils/logger'



// Redis client singleton
let redisClient: Redis | null = null

/**
 * Get Redis client instance
 * Creates connection if it doesn't exist
 * Throws error in build/prerender environment
 */
export function getRedisClient(maxRetriesPerRequest?: number | null): Redis | null {
  if (!redisClient) {
    // Check if we're in a build/prerender environment
    redisClient = createRedisClient(1)
  }

  return redisClient
}

export function createRedisClient(maxRetriesPerRequest?: number | null): Redis | null {
  logger.warn(`[redis] node_env: ${process.env.NODE_ENV}`)

  // Check if we're in a build/prerender environment
  if (process.env.NODE_ENV === 'prerender') {
    logger.warn('Redis client not created in build/prerender environment')
    return null
  }

  redisClient = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0'),
    maxRetriesPerRequest: maxRetriesPerRequest,
    lazyConnect: true,
    reconnectOnError: (err) => {
      const targetError = 'READONLY'
      return err.message.includes(targetError)
    },
  })

  return redisClient
}

/**
 * Redis service class with convenience methods
 */
export class RedisService {
  private client: Redis

  constructor() {
    this.client = getRedisClient(1)
  }

  /**
   * Set key with expiration
   */
  async setWithExpiry(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.client.setex(key, ttlSeconds, value)
  }

  /**
   * Get value by key
   */
  async get(key: string): Promise<string | null> {
    return await this.client.get(key)
  }

  /**
   * Delete key
   */
  async del(key: string): Promise<void> {
    await this.client.del(key)
  }

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key)
    return result === 1
  }

  /**
   * Increment numeric value
   */
  async incr(key: string): Promise<number> {
    return await this.client.incr(key)
  }

  /**
   * Increment with expiration
   */
  async incrWithExpiry(key: string, ttlSeconds: number): Promise<number> {
    const value = await this.client.incr(key)
    if (value === 1) {
      await this.client.expire(key, ttlSeconds)
    }
    return value
  }

  /**
   * Set JSON value
   */
  async setJSON(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const jsonString = JSON.stringify(value)
    if (ttlSeconds) {
      await this.client.setex(key, ttlSeconds, jsonString)
    } else {
      await this.client.set(key, jsonString)
    }
  }

  /**
   * Get JSON value
   */
  async getJSON<T>(key: string): Promise<T | null> {
    const jsonString = await this.client.get(key)
    if (!jsonString) return null

    try {
      return JSON.parse(jsonString) as T
    } catch (error) {
      logger.error(`Error parsing JSON for key ${key}:`, error)
      return null
    }
  }

  /**
   * Check Redis connection health
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency?: number }> {
    try {
      const start = Date.now()
      await this.client.ping()
      const latency = Date.now() - start

      return { status: 'healthy', latency }
    } catch (error) {
      logger.error('Redis health check failed:', error)
      return { status: 'unhealthy' }
    }
  }

  /**
   * Close Redis connection
   */
  async disconnect(): Promise<void> {
    if (redisClient) {
      await redisClient.quit()
      redisClient = null
    }
  }

  getRedisClient(): Redis {
    return this.client
  }
}

/**
 * Singleton Redis service instance
 */
export const redisService = new RedisService()

export default redisService