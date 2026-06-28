/**
 * Storage Service Factory
 * Simplified factory pattern for creating storage services
 */

import { logger } from '~~/server/utils/logger'
import type {
  IStorageService,
  IStorageServiceFactory,
  StorageProvider,
  StorageConfig
} from '~~/server/types/storage'


/**
 * Storage Service Factory Implementation
 */
export class StorageServiceFactory implements IStorageServiceFactory {
  private providers = new Map<StorageProvider, new (config: StorageConfig) => IStorageService>()

  /**
   * Create a storage service instance
   */
  
  create(config: StorageConfig): IStorageService {
    // Get provider class
    const ProviderClass = this.providers.get(config.provider)
    if (!ProviderClass) {
      throw new Error(`Storage provider '${config.provider}' is not registered`)
    }

    try {
      // Create new instance
      const instance = new ProviderClass(config)
      return instance
    } catch (error) {
      logger.error(`Failed to create storage service for provider '${config.provider}':`, error)
      throw new Error(`Failed to create storage service: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get storage service by provider
   */
  getProvider(provider: StorageProvider): IStorageService {
    // Create default config for provider
    const defaultConfig = this.getDefaultConfig(provider)
    return this.create(defaultConfig)
  }

  /**
   * Register a new storage provider
   */
  registerProvider(
    provider: StorageProvider,
    serviceClass: new (config: StorageConfig) => IStorageService
  ): void {
    this.providers.set(provider, serviceClass)
    logger.info(`Registered storage provider: ${provider}`)
  }

  /**
   * Get default configuration for a provider
   */
  private getDefaultConfig(provider: StorageProvider): StorageConfig {
    const envPrefix = this.getEnvPrefix(provider)

    const config: StorageConfig = {
      provider,
      accessKey: process.env[`${envPrefix}_ACCESS_KEY`] || process.env[`${envPrefix}_ACCESS_KEY_ID`],
      secretKey: process.env[`${envPrefix}_SECRET_KEY`] || process.env[`${envPrefix}_SECRET_ACCESS_KEY`],
      bucket: process.env[`${envPrefix}_BUCKET`],
      domain: process.env[`${envPrefix}_DOMAIN`],
      region: process.env[`${envPrefix}_REGION`]
    }

    return config
  }

  /**
   * Get environment variable prefix for provider
   */
  private getEnvPrefix(provider: StorageProvider): string {
    switch (provider) {
      case 'qiniu':
        return 'QINIU'
      case 'aliyun':
        return 'ALIYUN_OSS'
      case 'aws':
        return 'AWS_S3'
      case 'tencent':
        return 'TENCENT_COS'
      default:
        return provider.toUpperCase()
    }
  }
}

/**
 * Global storage service factory instance
 */
export const storageFactory = new StorageServiceFactory()

/**
 * Convenience function to create storage service
 */
export function createStorageService(config: StorageConfig): IStorageService {
  return storageFactory.create(config)
}

/**
 * Convenience function to get storage service by provider
 */
export function getStorageService(provider: StorageProvider): IStorageService {
  return storageFactory.getProvider(provider)
}

export default storageFactory