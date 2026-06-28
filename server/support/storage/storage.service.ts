/**
 * Simplified Storage Service
 * High-level storage service interface with only core operations
 */

import { getDefaultStorageService } from './index'
import type {
  IStorageService,
  StorageProvider,
  StorageConfig,
  UploadOptions,
  UploadFile,
  FileUploadResponse,
  PresignedUrlOptions
} from '~~/server/types/storage'
import { logger } from '@@/server/utils/logger'



/**
 * Simplified Storage Service
 * Provides a high-level interface for storage operations
 */
export class StorageService {
  private storageService: IStorageService

  private static _instance: StorageService

  constructor(storageService?: IStorageService) {
    this.storageService = storageService || getDefaultStorageService()
  }

  /**
   * Get singleton instance of StorageService
   */
  static instance(): StorageService {
    if (!StorageService._instance) {
      StorageService._instance = new StorageService()
    }
    return StorageService._instance
  }

  /**
   * Get current storage provider
   */
  getProvider(): StorageProvider {
    return this.storageService.provider
  }

  /**
   * Get upload token for client-side uploads
   */
  async getUploadToken(options: UploadOptions = {}): Promise<string> {
    try {
      return await this.storageService.getUploadToken(options)
    } catch (error) {
      logger.error('Failed to get upload token:', error)
      throw new Error(`Failed to get upload token: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Upload file from server-side
   */
  async uploadFile(file: UploadFile, options: UploadOptions = {}): Promise<FileUploadResponse> {
    try {
      return await this.storageService.uploadFile(file, options)
    } catch (error) {
      logger.error('Failed to upload file:', error)
      throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get download URL for a file
   */
  getDownloadUrl(key: string, options: PresignedUrlOptions = {}): string {
    try {
      return this.storageService.getDownloadUrl(key, options)
    } catch (error) {
      logger.error('Failed to get download URL:', error)
      throw new Error(`Failed to get download URL: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Delete a file
   */
  async deleteFile(key: string): Promise<void> {
      await this.storageService.deleteFile(key)

  }
}
