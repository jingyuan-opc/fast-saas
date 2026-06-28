/**
 * Qiniu Storage Service Implementation
 * Simplified implementation with only core operations: token, upload, download, delete
 */

import { QiniuService } from '~~/server/support/storage/providers/qiniu'
import type {
  IStorageService,
  StorageConfig,
  UploadOptions,
  UploadFile,
  FileUploadResponse,
  PresignedUrlOptions
} from '~~/server/types/storage'
import { StorageProvider } from '~~/server/types/storage'
import { QiniuConfig, DeleteOptions } from '~~/server/types/storage'

/**
 * Qiniu Storage Service
 * Implements core storage interface using Qiniu cloud storage
 */
export class QiniuStorageService implements IStorageService {
  private qiniuService: QiniuService
  public readonly provider: StorageProvider

  constructor(public readonly config: StorageConfig) {
    this.provider = StorageProvider.QINIU
    // Convert StorageConfig to QiniuConfig
    const qiniuConfig: QiniuConfig = {
      accessKey: config.accessKey || '',
      secretKey: config.secretKey || '',
      bucket: config.bucket || '',
      domain: config.domain || '',
      region: config.region
    }

    this.qiniuService = new QiniuService(qiniuConfig)
  }

  async getUploadToken(options: UploadOptions = {}): Promise<string> {
    return await this.qiniuService.getUploadToken(options)
  }

  async uploadFile(file: UploadFile, options: UploadOptions = {}): Promise<FileUploadResponse> {
    return await this.qiniuService.uploadFile(file, options)
  }

  getDownloadUrl(key: string, options: PresignedUrlOptions = {}): string {
    return this.qiniuService.getDownloadUrl(key, options)
  }

  async deleteFile(key: string): Promise<void> {
    await this.qiniuService.deleteFile(key, new DeleteOptions({ key }))
  }
}