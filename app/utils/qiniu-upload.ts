/**
 * Client-side Qiniu Upload Utility
 * Using Qiniu JavaScript SDK for improved upload functionality
 */

import * as qiniu from 'qiniu-js'

interface UploadTokenResponse {
  token: string
  domain: string

}

export interface QiniuUploadConfig {

  retryCount?: number

}

interface UploadProgress {
  loaded: number
  total: number
  percent: number
  time?: number
  speed?: number
}

export interface QiniuUploadOptions {
  key?: string
  customVars?: Record<string, string>
  onProgress?: (progress: UploadProgress) => void
  onError?: (error: Error) => void
  onComplete?: (result: { key: string; url: string; hash: string }) => void
  config?: QiniuUploadConfig
}

// API interface to match the $api plugin
interface ApiClient {
  get<T>(url: string, options?: { toast?: boolean; headers?: Record<string, string>; signal?: AbortSignal }): Promise<T>
  post<T>(url: string, body?: any, options?: { toast?: boolean; headers?: Record<string, string>; signal?: AbortSignal }): Promise<T>
  put<T>(url: string, body?: any, options?: { toast?: boolean; headers?: Record<string, string>; signal?: AbortSignal }): Promise<T>
  patch<T>(url: string, body?: any, options?: { toast?: boolean; headers?: Record<string, string>; signal?: AbortSignal }): Promise<T>
  delete<T>(url: string, options?: { toast?: boolean; headers?: Record<string, string>; signal?: AbortSignal }): Promise<T>
}

export class QiniuUploader {
  private tokenCache: UploadTokenResponse | null = null
  private uploadConfig: Required<QiniuUploadConfig>
  private api: ApiClient

  constructor(api: ApiClient, config: QiniuUploadConfig = {}) {
    this.api = api
    this.uploadConfig = {
      retryCount: 1,
      ...config
    }
  }

  /**
   * Get upload token from API
   */
  private async getUploadToken(): Promise<UploadTokenResponse> {
    try {
      const response = await this.api.get<UploadTokenResponse>('/api/upload/token', { toast: false })
      this.tokenCache = response
      return response
    } catch (error) {
      throw new Error(`Failed to get upload token: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }



  /**
   * Generate unique file key
   */
  private generateFileKey(filename: string, directory?: string): string {
    const parts: string[] = []

    if (directory) {
      parts.push(directory.replace(/^\/+|\/+$/g, ''))
    }

    // Add timestamp to avoid conflicts
    const timestamp = Date.now()
    const ext = filename.split('.').pop()
    const base = ext ? filename.slice(0, -(ext.length + 1)) : filename
    const filenameWithTimestamp = `${base}_${timestamp}${ext ? '.' + ext : ''}`

    parts.push(filenameWithTimestamp)

    return parts.join('/')
  }

  /**
   * Get Qiniu region object
   */
  private getRegion(region: string): any {
    switch (region.toLowerCase()) {
      case 'z0': return qiniu.region.z0 // East China
      case 'z1': return qiniu.region.z1 // North China
      case 'z2': return qiniu.region.z2 // South China
      case 'na0': return qiniu.region.na0 // North America
      case 'as0': return qiniu.region.as0 // Southeast Asia
      case 'cn-east-2': return qiniu.region.cnEast2 // East China 2
      default: return qiniu.region.z0
    }
  }

  /**
   * Upload file to Qiniu using qiniu-js SDK
   */
  async uploadFile(file: File, options: QiniuUploadOptions = {}): Promise<{ key: string; url: string; hash: string }> {
    try {
      // Try to get upload token first
      let tokenData: UploadTokenResponse


      tokenData = await this.getUploadToken()


      // Generate file key if not provided
      const key = options.key || this.generateFileKey(file.name)

      // Configure Qiniu
      const config = {

        retryCount: this.uploadConfig.retryCount,

      }

      // Put extra options
      const putExtra = {
        fname: file.name,
        params: options.customVars || {},
        mimeType: file.type
      }

      // Use Qiniu JavaScript SDK for upload
      return new Promise((resolve, reject) => {
        const observable = qiniu.upload(file, key, tokenData.token, putExtra, config)

        const subscription = observable.subscribe({
          next: (res: any) => {
            // Handle upload progress
            const progress: UploadProgress = {
              loaded: res.total.loaded || 0,
              total: res.total.size || file.size,
              percent: res.total.percent || 0,
              time: res.total.time,
              speed: res.total.speed
            }
            options.onProgress?.(progress)
          },
          error: (err: any) => {
            const error = new Error(err.message || 'Upload failed')
            options.onError?.(error)
            reject(error)
          },
          complete: (res: any) => {
            const uploadResult = {
              key: res.key,
              hash: res.hash,
              url: `${tokenData.domain}/${res.key}`
            }
            options.onComplete?.(uploadResult)
            resolve(uploadResult)
          }
        })

          // Store subscription for potential cancellation
          ; (this as any)._currentSubscription = subscription
      })
    } catch (error) {
      const err = new Error(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      options.onError?.(err)

      // Try fallback upload if main upload fails
      console.warn('Qiniu upload failed, trying fallback:', err)
      return Promise.reject(err)
    }
  }

  /**
   * Cancel current upload
   */
  cancelUpload(): void {
    if ((this as any)._currentSubscription) {
      (this as any)._currentSubscription.unsubscribe()
        ; (this as any)._currentSubscription = null
    }
  }

  /**
   * Upload file with automatic retry
   */
  async uploadFileWithRetry(file: File, options: QiniuUploadOptions = {}): Promise<{ key: string; url: string; hash: string }> {
    return await this.uploadFile(file, options)
  }
}

/**
 * Create a QiniuUploader instance with the provided API client
 */
export function createQiniuUploader(api: ApiClient, config: QiniuUploadConfig = {}): QiniuUploader {
  return new QiniuUploader(api, config)
}

/**
 * Upload file to Qiniu Cloud Storage (convenience function)
 * Note: This function requires the API client to be passed in
 */
export async function uploadToQiniu(
  api: ApiClient,
  file: File,
  options: QiniuUploadOptions = {}
): Promise<{ key: string; url: string; hash: string }> {
  const uploader = createQiniuUploader(api)
  return uploader.uploadFileWithRetry(file, options)
}