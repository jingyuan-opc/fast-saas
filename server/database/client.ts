/**
 * Database client configuration and utilities
 * Using Drizzle ORM with MySQL for type-safe database operations
 */

import { drizzle } from 'drizzle-orm/mysql2'
import mysql, { PoolOptions } from 'mysql2/promise'
import * as schema from './schema/schema'
import * as bizSchem from './schema/biz.schema';

import { logger } from '~~/server/utils/logger'
/**
 * MySQL connection pool configuration
 */

const mysqlConf:PoolOptions = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 100,
  timezone: '+08:00'
}

// Lazy initialization of connection pool and drizzle instance
let pool: mysql.Pool | null = null
let drizzleInstance:any = null

/**
 * Get database connection pool
 * Creates connection pool if it doesn't exist
 */
function getPool(): mysql.Pool | null {
  if (!pool) {
    logger.warn(`[database] node_env: ${process.env.NODE_ENV}`)
    if (process.env.NODE_ENV === 'prerender') {
      logger.warn('Database connection pool not created in build/prerender environment')
      return null
    }
    logger.warn('ready create database pool, conf', mysqlConf)
    pool = mysql.createPool(mysqlConf)
    logger.warn('database pool created')
  }
  return pool
}

/**
 * Get drizzle instance
 * Creates instance if it doesn't exist
 */
export function getDb() {
  if (!drizzleInstance) {
    let dpool = getPool()
    if (!dpool) {
      return null
    }
    drizzleInstance = drizzle(dpool, { schema: {...schema, ...bizSchem}, mode: 'default' })
  }
  return drizzleInstance
}

/**
 * Drizzle instance with schema - backward compatibility
 */
export const db = getDb()

export async function closeDb() {
  if (pool) {
    try {
      await pool.end()
      pool = null
      logger.warn('✅ Database connection pool shutdown completed')
    } catch (error) {
      logger.error('Error shutting down database connection pool:', error)
    }
  }
}


export default db
