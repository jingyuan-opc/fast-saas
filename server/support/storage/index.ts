/**
 * Storage Service Module
 * Simplified storage service with only core operations
 */

import { storageFactory } from './storage-factory.service'
import { QiniuStorageService } from './providers/qiniu.service'
import type { IStorageService, StorageConfig } from '~~/server/types/storage'
import { StorageProvider } from '~~/server/types/storage'
import { logger } from '@@/server/utils/logger'



/**
 * Initialize storage services
 * Register Qiniu storage provider only
 */
export function initializeStorageServices(): void {
  try {
    // Register Qiniu storage provider
    storageFactory.registerProvider(
      StorageProvider.QINIU,
      QiniuStorageService
    )

    logger.info('Storage services initialized successfully')

  } catch (error) {
    logger.error('Failed to initialize storage services:', error)
    throw error
  }
}

/**
 * Get storage service by provider
 */
export function getStorageService(provider: StorageProvider): IStorageService {
  return storageFactory.getProvider(provider)
}

/**
 * Create storage service with custom config
 */
export function createStorageService(config: StorageConfig): IStorageService {
  return storageFactory.create(config)
}

/**
 * Get default storage service
 * Uses Qiniu as default provider
 */
export function getDefaultStorageService(): IStorageService {
  return getStorageService(StorageProvider.QINIU)
}


/**
 * Export main storage service factory
 */
export default storageFactory