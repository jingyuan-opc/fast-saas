/**
 * Qiniu Cloud Storage Service
 * Core business logic for file upload and management using Qiniu Cloud Storage
 * Follows clean architecture principles with proper separation of concerns
 */

import qiniu from "qiniu"
import {
  CopyOptions,
  DeleteOptions,
  MoveOptions
} from '~~/server/types/storage'
import type {
  QiniuConfig,
  UploadOptions,
  UploadToken,
  PresignedUrlOptions,
  PresignedUrl,
  FileListOptions,
  FileListResponse,
  ImageProcessOptions,
  VideoProcessOptions,
  AudioProcessOptions
} from '~~/server/types/storage'
import { logger } from '@@/server/utils/logger'

import type {
  QiniuConfig,
  UploadOptions,
  UploadFile,
  BatchUploadResult,
  FileUploadResponse,
  PresignedUrlOptions,
  PresignedUrl,
  UploadRequest,
  UploadResponse,
  UploadConfig,
  UploadProgress,
  ImageProcessOptions,
  VideoProcessOptions,
  AudioProcessOptions,
  FileListOptions,
  FileListResponse
} from '~~/server/types/storage'
import {
  DeleteOptions,
  CopyOptions,
  MoveOptions
} from '~~/server/types/storage'



// Type definitions for utility functions
interface FileInfo {
  key: string
  hash: string
  fsize: number
  mimeType: string
  putTime: number
}

/**
 * Generate upload token for client-side uploads
 */
function generateUploadToken(
  config: QiniuConfig,
  options: UploadOptions = {}
): string {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)

  const putPolicy = new qiniu.rs.PutPolicy({
    scope: config.bucket,
    expires: 600, // 10分钟 default
  })

  const token = putPolicy.uploadToken(mac)

  return token
}

/**
 * Generate private download URL
 */
function generatePrivateDownloadUrl(
  config: QiniuConfig,
  key: string,
  options: PresignedUrlOptions = {}
): PresignedUrl {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  if (config.useCdnDomains) {
    config_qiniu.useCdnDomain = true
  }

  const domain = config.domain.replace(/\/$/, '')
  const url = `${domain}/${key}`

  const deadline = options.expires
    ? Date.now() + options.expires * 1000
    : Date.now() + (config.privateUrlExpires || 3600) * 1000

  // Generate private access URL using qiniu SDK
  const timestamp = Math.floor(deadline / 1000)
  const accessUrl = `${url}?e=${timestamp}`

  // Use proper qiniu SDK methods for signing
  try {
    // @ts-ignore - signature method may not be in type definitions
    const encodedSign = qiniu.util.base64ToUrlSafe(mac.signature(accessUrl))
    const signedUrl = `${accessUrl}&token=${config.accessKey}:${encodedSign}`

    return {
      url: signedUrl,
      expiresAt: deadline,
      absoluteUrl: signedUrl
    }
  } catch (error) {
    // Fallback to simple URL if signing fails
    return {
      url,
      expiresAt: deadline,
      absoluteUrl: url
    }
  }
}

/**
 * Get public download URL
 */
function generatePublicDownloadUrl(
  config: QiniuConfig,
  key: string,
  options: PresignedUrlOptions = {}
): PresignedUrl {
  const domain = config.domain.replace(/\/$/, '')
  let url = `${domain}/${key}`

  if (options.process) {
    url = `${url}?${options.process}`
  }

  if (options.style) {
    url = `${url}?${options.style}`
  }

  if (options.fop) {
    url = `${url}?${options.fop}`
  }

  if (options.download) {
    const separator = url.includes('?') ? '&' : '?'
    url = `${url}${separator}download=1`
  }

  return {
    url,
    expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year
    absoluteUrl: url
  }
}

/**
 * Build image processing URL
 */
function buildImageProcessUrl(
  config: QiniuConfig,
  key: string,
  options: ImageProcessOptions
): string {
  const domain = config.domain.replace(/\/$/, '')
  let processUrl = `${domain}/${key}`

  const params: string[] = []

  if (options.thumbnail) {
    const { width, height, quality, format } = options.thumbnail
    let thumbnail = `imageMogr2/thumbnail/`

    if (width && height) {
      thumbnail += `${width}x${height}`
    } else if (width) {
      thumbnail += `${width}x`
    } else if (height) {
      thumbnail += `x${height}`
    }

    if (quality) {
      thumbnail += `/quality/${quality}`
    }

    if (format) {
      thumbnail += `/format/${format}`
    }

    params.push(thumbnail)
  }

  if (options.resize) {
    const { width, height, quality, ignoreErr } = options.resize
    let resize = `imageMogr2/resize/`

    if (width && height) {
      resize += `${width}x${height}`
    } else if (width) {
      resize += `${width}x`
    } else if (height) {
      resize += `x${height}`
    }

    if (quality) {
      resize += `/quality/${quality}`
    }

    if (ignoreErr !== undefined) {
      resize += `/ignore-error/${ignoreErr ? 1 : 0}`
    }

    params.push(resize)
  }

  if (options.crop) {
    const { width, height, gravity, x, y } = options.crop
    let crop = `imageMogr2/crop/`

    if (width && height) {
      crop += `${width}x${height}`

      if (gravity) {
        crop += `/gravity/${gravity}`
      }

      if (x) {
        crop += `/dx/${x}`
      }

      if (y) {
        crop += `/dy/${y}`
      }
    }

    params.push(crop)
  }

  if (options.watermark) {
    const { text, image, opacity, position } = options.watermark

    if (text) {
      params.push(`watermark/1/text/${encodeURIComponent(text)}`)

      if (opacity) {
        params.push(`/dissolve/${opacity}`)
      }

      if (position) {
        params.push(`/gravity/${position}`)
      }
    } else if (image) {
      params.push(`watermark/2/image/${encodeURIComponent(image)}`)

      if (opacity) {
        params.push(`/dissolve/${opacity}`)
      }

      if (position) {
        params.push(`/gravity/${position}`)
      }
    }
  }

  if (params.length > 0) {
    processUrl += '?' + params.join('/')
  }

  return processUrl
}

/**
 * Build video processing URL
 */
function buildVideoProcessUrl(
  config: QiniuConfig,
  key: string,
  options: VideoProcessOptions
): string {
  const domain = config.domain.replace(/\/$/, '')
  let processUrl = `${domain}/${key}`

  const params: string[] = []

  if (options.thumbnail) {
    const { time, format, width, height } = options.thumbnail

    let thumbnail = 'videoMogr2/thumbnail/'

    if (time) {
      thumbnail += `/atTime/${time}`
    }

    if (width) {
      thumbnail += `/width/${width}`
    }

    if (height) {
      thumbnail += `/height/${height}`
    }

    if (format) {
      thumbnail += `/format/${format}`
    }

    params.push(thumbnail)
  }

  if (options.avinfo) {
    params.push('avinfo')
  }

  if (options.duration) {
    params.push('duration')
  }

  if (params.length > 0) {
    processUrl += '?' + params.join('/')
  }

  return processUrl
}

/**
 * Build audio processing URL
 */
function buildAudioProcessUrl(
  config: QiniuConfig,
  key: string,
  options: AudioProcessOptions
): string {
  const domain = config.domain.replace(/\/$/, '')
  let processUrl = `${domain}/${key}`

  const params: string[] = []

  if (options.format) {
    params.push(`format/${options.format}`)
  }

  if (options.avinfo) {
    params.push('avinfo')
  }

  if (options.duration) {
    params.push('duration')
  }

  if (params.length > 0) {
    processUrl += '?' + params.join('/')
  }

  return processUrl
}

/**
 * List files in bucket
 */
async function listFilesUtil(
  config: QiniuConfig,
  options: FileListOptions = {}
): Promise<FileListResponse> {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  const bucketManager = new qiniu.rs.BucketManager(mac, config_qiniu)

  return new Promise((resolve, reject) => {
    bucketManager.listPrefix(
      config.bucket,
      options as any,
      (err, respBody, respInfo) => {
        if (err) {
          reject(err)
          return
        }

        if (respInfo.statusCode === 200) {
          resolve({
            items: respBody.items || [],
            commonPrefixes: respBody.commonPrefixes || [],
            marker: respBody.marker
          })
        } else {
          reject(new Error(`Failed to list files: ${respInfo.statusCode}`))
        }
      }
    )
  })
}

/**
 * Delete file from bucket
 */
async function deleteFileUtil(
  config: QiniuConfig,
  key: string,
  options: DeleteOptions = new DeleteOptions({ key })
): Promise<void> {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  const bucketManager = new qiniu.rs.BucketManager(mac, config_qiniu)


  await bucketManager.delete(config.bucket, key)
}

/**
 * Copy file within bucket
 */
async function copyFileUtil(
  config: QiniuConfig,
  srcKey: string,
  destKey: string,
  options: CopyOptions = new CopyOptions()
): Promise<void> {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  const bucketManager = new qiniu.rs.BucketManager(mac, config_qiniu)
  const srcBucket = options.srcBucket || config.bucket
  const destBucket = options.destBucket || config.bucket

  return new Promise((resolve, reject) => {
    bucketManager.copy(
      srcBucket,
      srcKey,
      destBucket,
      destKey,
      options as any,
      (err, respBody, respInfo) => {
        if (err) {
          reject(err)
          return
        }

        if (respInfo.statusCode === 200) {
          resolve()
        } else {
          reject(new Error(`Failed to copy file: ${respInfo.statusCode}`))
        }
      }
    )
  })
}

/**
 * Move file within bucket
 */
async function moveFileUtil(
  config: QiniuConfig,
  srcKey: string,
  destKey: string,
  options: MoveOptions = new MoveOptions()
): Promise<void> {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  const bucketManager = new qiniu.rs.BucketManager(mac, config_qiniu)
  const srcBucket = options.srcBucket || config.bucket
  const destBucket = options.destBucket || config.bucket

  return new Promise((resolve, reject) => {
    bucketManager.move(
      srcBucket,
      srcKey,
      destBucket,
      destKey,
      options as any,
      (err, respBody, respInfo) => {
        if (err) {
          reject(err)
          return
        }

        if (respInfo.statusCode === 200) {
          resolve()
        } else {
          reject(new Error(`Failed to move file: ${respInfo.statusCode}`))
        }
      }
    )
  })
}

/**
 * Check if file exists
 */
async function fileExistsUtil(
  config: QiniuConfig,
  key: string
): Promise<boolean> {
  const mac = new qiniu.auth.digest.Mac(config.accessKey, config.secretKey)
  const config_qiniu = new qiniu.conf.Config()

  if (config.region) {
    config_qiniu.zone = qiniu.zone[config.region as keyof typeof qiniu.zone] || qiniu.zone.Zone_z0
  }

  const bucketManager = new qiniu.rs.BucketManager(mac, config_qiniu)

  return new Promise((resolve, reject) => {
    bucketManager.stat(config.bucket, key, (err, respBody, respInfo) => {
      if (err) {
        reject(err)
        return
      }

      if (respInfo.statusCode === 200) {
        resolve(true)
      } else if (respInfo.statusCode === 612) {
        resolve(false)
      } else {
        reject(new Error(`Failed to check file: ${respInfo.statusCode}`))
      }
    })
  })
}

/**
 * Generate unique file key
 */
function generateFileKey(
  directory: string = '',
  filename: string,
  prefix: string = '',
  timestamp: boolean = true
): string {
  const parts: string[] = []

  if (directory) {
    parts.push(directory.replace(/^\/+|\/+$/g, ''))
  }

  if (prefix) {
    parts.push(prefix.replace(/\/+$/g, ''))
  }

  let name = filename

  if (timestamp) {
    const ext = name.split('.').pop()
    const base = ext ? name.slice(0, -(ext.length + 1)) : name
    name = `${base}_${Date.now()}${ext ? '.' + ext : ''}`
  }

  parts.push(name)

  return parts.join('/')
}

/**
 * Validate file type
 */
function isValidFileType(
  filename: string,
  allowedTypes: string[]
): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  return allowedTypes.includes(ext)
}

/**
 * Get file extension
 */
function getFileExtension(filename: string): string {
  return (filename.split('.').pop() || '').toLowerCase()
}

/**
 * Check if file is image
 */
function isImageFile(filename: string): boolean {
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp']
  return isValidFileType(filename, imageTypes)
}

/**
 * Check if file is video
 */
function isVideoFile(filename: string): boolean {
  const videoTypes = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv', 'm4v']
  return isValidFileType(filename, videoTypes)
}

/**
 * Check if file is audio
 */
function isAudioFile(filename: string): boolean {
  const audioTypes = ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a']
  return isValidFileType(filename, audioTypes)
}

/**
 * Qiniu Storage Service Class
 * Implements all file upload and management operations
 */
export class QiniuService {
  private config: QiniuConfig
  private mac: qiniu.auth.digest.Mac
  private bucketManager: qiniu.rs.BucketManager
  private config_qiniu: qiniu.conf.Config

  constructor(config: QiniuConfig) {
    this.config = config;

    this.mac = new qiniu.auth.digest.Mac(this.config.accessKey, this.config.secretKey)
    this.config_qiniu = new qiniu.conf.Config()


    // Configure additional options
    if (this.config.useCdnDomains) {
      this.config_qiniu.useCdnDomain = true
    }

    this.bucketManager = new qiniu.rs.BucketManager(this.mac, this.config_qiniu)
  }

  /**
   * Get upload token for client-side uploads
   */
  async getUploadToken(options: UploadOptions = {}): Promise<string> {
    try {
      const token = generateUploadToken(this.config, options)
      return token;
    } catch (error) {
      throw new Error(`Failed to generate upload token: ${error}`)
    }
  }

  /**
   * Upload file from server-side
   */
  async uploadFile(
    file: UploadFile,
    options: UploadOptions = {}
  ): Promise<FileUploadResponse> {
    try {
      const key = options.key || generateFileKey('', file.name)
      const formUploader = new qiniu.form_up.FormUploader(this.config_qiniu)
      const putExtra = new qiniu.form_up.PutExtra()

      // Configure put extra
      if (options.mimeType) {
        putExtra.mimeType = options.mimeType
      }

      // Get upload token first
      const token = await this.getUploadToken({ key })

      // Upload file
      const result = await new Promise((resolve: (value: unknown) => void, reject: (reason?: unknown) => void) => {
        formUploader.put(
          token,
          key,
          file.file,
          putExtra,
          (err: unknown, respBody: unknown, respInfo: unknown) => {
            if (err) {
              reject(err)
              return
            }

            if ((respInfo as { statusCode?: number }).statusCode === 200) {
              resolve(respBody)
            } else {
              reject(new Error(`Upload failed: ${(respInfo as { statusCode?: number }).statusCode}`))
            }
          }
        )
      })

      const domain = this.config.domain.replace(/\/$/, '')
      const url = `${domain}/${(result as { key: string }).key}`

      return {
        key: (result as { key: string }).key,
        url

      }
    } catch (error) {
      throw new Error(`Failed to upload file: ${error}`)
    }
  }

  /**
   * Upload multiple files (batch upload)
   */
  async uploadFiles(
    files: UploadFile[],
    options: UploadOptions = {}
  ): Promise<BatchUploadResult> {
    const success: FileUploadResponse[] = []
    const failed: Array<{
      index: number
      error: string
      file: UploadFile
    }> = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file) {
        failed.push({
          index: i,
          error: 'Invalid file',
          file: undefined as any
        })
        continue
      }

      try {
        // Build file options without undefined values
        const fileOptions: UploadOptions = {
          ...options
        }

        if (options.key) {
          fileOptions.key = `${options.key}_${i}`
        }

        const result = await this.uploadFile(file, fileOptions)
        success.push(result)
      } catch (error) {
        failed.push({
          index: i,
          error: error instanceof Error ? error.message : 'Unknown error',
          file
        })
      }
    }

    return {
      success,
      failed
    }
  }

  /**
   * Get download URL for a file
   */
  getDownloadUrl(key: string, options: PresignedUrlOptions = {}): string {
    if (this.isPublicBucket()) {
      const presignedUrl = generatePublicDownloadUrl(this.config, key, options)
      return presignedUrl.url
    } else {
      const presignedUrl = generatePrivateDownloadUrl(this.config, key, options)
      return presignedUrl.url
    }
  }

  /**
   * Get private download URL
   */
  getPrivateDownloadUrl(key: string, options: PresignedUrlOptions = {}): PresignedUrl {
    return generatePrivateDownloadUrl(this.config, key, options)
  }

  /**
   * Get public download URL
   */
  getPublicDownloadUrl(key: string, options: PresignedUrlOptions = {}): PresignedUrl {
    return generatePublicDownloadUrl(this.config, key, options)
  }

  /**
   * Build processed image URL
   */
  buildImageUrl(key: string, options: ImageProcessOptions): string {
    return buildImageProcessUrl(this.config, key, options)
  }

  /**
   * Build processed video URL
   */
  buildVideoUrl(key: string, options: VideoProcessOptions): string {
    return buildVideoProcessUrl(this.config, key, options)
  }

  /**
   * Build processed audio URL
   */
  buildAudioUrl(key: string, options: AudioProcessOptions): string {
    return buildAudioProcessUrl(this.config, key, options)
  }

  /**
   * List files in bucket
   */
  async listFiles(options: FileListOptions = {}): Promise<FileListResponse> {
    try {
      return await listFilesUtil(this.config, options)
    } catch (error) {
      logger.error(`Failed to list files: ${error}`)
      throw new Error('Failed to list files')
    }
  }

  /**
   * Delete file
   */
  async deleteFile(key: string, options: DeleteOptions = new DeleteOptions({ key })): Promise<void> {
    try {
      await deleteFileUtil(this.config, key, options)
    } catch (error) {
      logger.error(`Failed to delete file: ${error}`)
      throw new Error('Failed to delete file')
    }
  }

  /**
   * Copy file
   */
  async copyFile(
    srcKey: string,
    destKey: string,
    options: CopyOptions = new CopyOptions({ sourceKey: srcKey, destKey })
  ): Promise<void> {
    try {
      await copyFileUtil(this.config, srcKey, destKey, options)
    } catch (error) {
      logger.error(`Failed to copy file: ${error}`)
      throw new Error('Failed to copy file')
    }
  }

  /**
   * Move file
   */
  async moveFile(
    srcKey: string,
    destKey: string,
    options: MoveOptions = new MoveOptions({ sourceKey: srcKey, destKey })
  ): Promise<void> {
    try {
      await moveFileUtil(this.config, srcKey, destKey, options)
    } catch (error) {
      logger.error(`Failed to move file: ${error}`)
      throw new Error('Failed to move file')
    }
  }

  /**
   * Check if file exists
   */
  async fileExists(key: string): Promise<boolean> {
    try {
      return await fileExistsUtil(this.config, key)
    } catch (error) {
      logger.error(`Failed to check file: ${error}`)
      return false
    }
  }

  /**
   * Get file info
   */
  async getFileInfo(key: string): Promise<FileInfo | null> {
    try {
      return await new Promise((resolve, reject) => {
        this.bucketManager.stat(this.config.bucket, key, (err, respBody, respInfo) => {
          if (err) {
            reject(err)
            return
          }

          if (respInfo.statusCode === 200) {
            resolve(respBody as FileInfo)
          } else {
            resolve(null)
          }
        })
      })
    } catch (error) {
      logger.error(`Failed to get file info: ${error}`)
      return null
    }
  }

  /**
   * Validate upload request
   */
  validateUploadRequest(request: UploadRequest): {
    valid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    if (!request.fileName) {
      errors.push('File name is required')
    }

    if (!request.fileType) {
      errors.push('File type is required')
    }

    if (request.fileSize <= 0) {
      errors.push('File size must be greater than 0')
    }

    // Validate file type
    const allowedTypes = this.getAllowedFileTypes()
    if (allowedTypes.length > 0 && !isValidFileType(request.fileName, allowedTypes)) {
      errors.push(`File type not allowed. Allowed types: ${allowedTypes.join(', ')}`)
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Get allowed file types
   */
  private getAllowedFileTypes(): string[] {
    // This can be configured based on your needs
    return [
      // Images
      'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp',
      // Documents
      'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt',
      // Videos
      'mp4', 'avi', 'mov', 'wmv', 'flv', 'webm', 'mkv',
      // Audio
      'mp3', 'wav', 'flac', 'aac', 'ogg',
      // Archives
      'zip', 'rar', '7z', 'tar', 'gz',
      // Code
      'js', 'ts', 'json', 'xml', 'html', 'css'
    ]
  }

  /**
   * Check if bucket is public
   */
  isPublicBucket(): boolean {
    // This is a simplified check - in real implementation,
    // you might want to check the actual bucket policy
    return true
  }

  /**
   * Generate file key with metadata
   */
  generateFileKeyWithMetadata(
    fileName: string,
    userId?: string,
    directory?: string,
    customPrefix?: string
  ): string {
    const parts: string[] = []

    // Add user directory if provided
    if (userId) {
      parts.push(`user/${userId}`)
    }

    // Add custom directory if provided
    if (directory) {
      parts.push(directory.replace(/^\/+|\/+$/g, ''))
    }

    // Add file type directory based on file type
    if (isImageFile(fileName)) {
      parts.push('images')
    } else if (isVideoFile(fileName)) {
      parts.push('videos')
    } else if (isAudioFile(fileName)) {
      parts.push('audio')
    } else {
      parts.push('documents')
    }

    // Add custom prefix if provided
    if (customPrefix) {
      parts.push(customPrefix)
    }

    // Add timestamp to avoid conflicts
    const timestamp = Date.now()
    const ext = fileName.split('.').pop()
    const base = ext ? fileName.slice(0, -(ext.length + 1)) : fileName
    const fileNameWithTimestamp = `${base}_${timestamp}${ext ? '.' + ext : ''}`

    parts.push(fileNameWithTimestamp)

    return parts.join('/')
  }

  /**
   * Get file statistics
   */
  async getFileStats(keys: string[]): Promise<{
    total: number
    totalSize: number
    files: Array<{
      key: string
      exists: boolean
      size: number
      type: string
      error?: string | undefined
    }>
  }> {
    const files = []
    let total = 0
    let totalSize = 0

    for (const key of keys) {
      total++
      let exists = false
      let size = 0
      let type = 'unknown'
      let error: string | undefined

      try {
        const fileInfo = await this.getFileInfo(key)
        if (fileInfo) {
          exists = true
          size = fileInfo.fsize
          type = isImageFile(key) ? 'image' : isVideoFile(key) ? 'video' : isAudioFile(key) ? 'audio' : 'other'
          totalSize += size
        }
      } catch (err) {
        error = err instanceof Error ? err.message : 'Unknown error'
      }

      files.push({ key, exists, size, type, error })
    }

    return { total, totalSize, files }
  }

  /**
   * Create thumbnail URL for images
   */
  getThumbnailUrl(key: string, width = 100, height = 100): string {
    if (!isImageFile(key)) {
      throw new Error('File is not an image')
    }

    return this.buildImageUrl(key, {
      key,
      thumbnail: {
        width,
        height,
        quality: 80,
        format: 'webp'
      }
    })
  }

  /**
   * Get optimized URL for web
   */
  getOptimizedUrl(key: string, quality = 80): string {
    if (isImageFile(key)) {
      return this.buildImageUrl(key, {
        key,
        thumbnail: {
          quality,
          format: 'webp'
        }
      })
    } else if (isVideoFile(key)) {
      return this.buildVideoUrl(key, {
        key,
        thumbnail: {
          width: 800,
          height: 450,
          format: 'jpg'
        }
      })
    } else {
      return this.getDownloadUrl(key)
    }
  }

  /**
   * Format upload progress
   */
  formatProgress(loaded: number, total: number): UploadProgress {
    return {
      loaded,
      total,
      percent: total > 0 ? (loaded / total) * 100 : 0
    }
  }

  /**
   * Get configuration
   */
  getConfig(): QiniuConfig {
    return { ...this.config }
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<QiniuConfig>): void {
    this.config = {
      ...this.config,
      ...newConfig
    }
  }
}

/**
 * Create Qiniu service instance
 */
export function createQiniuService(config: QiniuConfig): QiniuService {
  return new QiniuService(config)
}

/**
 * Singleton instance (optional, use with caution)
 */
let qiniuServiceInstance: QiniuService | null = null

/**
 * Get singleton instance of Qiniu service
 */
export function getQiniuService(config?: QiniuConfig): QiniuService {
  if (!qiniuServiceInstance && config) {
    qiniuServiceInstance = new QiniuService(config)
  }

  if (!qiniuServiceInstance) {
    throw new Error('Qiniu service not initialized. Please provide config.')
  }

  return qiniuServiceInstance
}

const qiniuConfig = {
  accessKey: process.env.QINIU_ACCESS_KEY || '',
  secretKey: process.env.QINIU_SECRET_KEY || '',
  bucket: process.env.QINIU_BUCKET || '',
  domain: process.env.QINIU_DOMAIN || '',
  region: process.env.QINIU_REGION || 'z0'
}

const qiniuService = new QiniuService(qiniuConfig)
export default qiniuService
