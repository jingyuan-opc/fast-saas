/**
 * Storage Service Types
 * Unified storage and upload type definitions for core operations: token, upload, download, delete
 */

// === Storage Configuration ===

export interface StorageConfig {
  provider: StorageProvider
  accessKey?: string
  secretKey?: string
  bucket?: string
  domain?: string
  region?: string
}

export enum StorageProvider {
  QINIU = 'qiniu',
  ALIYUN = 'aliyun',
  AWS = 'aws',
  TENCENT = 'tencent'
}

// === Qiniu Configuration ===

export class QiniuConfig {
  accessKey: string
  secretKey: string
  bucket: string
  domain: string
  region?: string
  zone?: string
  useCdnDomains?: boolean
  useAccelerateDomain?: boolean
  privateUrlExpires?: number

  constructor(data: Partial<QiniuConfig> = {}) {
    this.accessKey = data.accessKey ?? ''
    this.secretKey = data.secretKey ?? ''
    this.bucket = data.bucket ?? ''
    this.domain = data.domain ?? ''
    if (data.region !== undefined) this.region = data.region
    if (data.zone !== undefined) this.zone = data.zone
    if (data.useCdnDomains !== undefined) this.useCdnDomains = data.useCdnDomains
    if (data.useAccelerateDomain !== undefined) this.useAccelerateDomain = data.useAccelerateDomain
    if (data.privateUrlExpires !== undefined) this.privateUrlExpires = data.privateUrlExpires
  }
}

// === Upload Types ===

export class UploadOptions {
  key?: string
  mimeType?: string
  expires?: number

  constructor(data: Partial<UploadOptions> = {}) {
    if (data.key !== undefined) this.key = data.key
    if (data.mimeType !== undefined) this.mimeType = data.mimeType
    if (data.expires !== undefined) this.expires = data.expires
  }
}

export class UploadFile {
  file: File | Buffer
  name: string
  size: number
  type: string

  constructor(data: Partial<UploadFile> = {}) {
    this.file = data.file ?? new Buffer(0)
    this.name = data.name ?? ''
    this.size = data.size ?? 0
    this.type = data.type ?? ''
  }
}

export class FileUploadResponse {
  key: string

  url: string


  constructor(data: Partial<FileUploadResponse> = {}) {
    this.key = data.key ?? ''

    this.url = data.url ?? ''

  }
}

export class UploadProgress {
  loaded: number
  total: number
  percent: number

  constructor(data: Partial<UploadProgress> = {}) {
    this.loaded = data.loaded ?? 0
    this.total = data.total ?? 0
    this.percent = data.percent ?? 0
  }
}

export class UploadToken {
  token: string
  expiresAt: number
  scope: string

  constructor(data: Partial<UploadToken> = {}) {
    this.token = data.token ?? ''
    this.expiresAt = data.expiresAt ?? 0
    this.scope = data.scope ?? ''
  }
}

export class BatchUploadResult {
  success: FileUploadResponse[]
  failed: Array<{
    index: number
    error: string
    file: UploadFile
  }>

  constructor(data: Partial<BatchUploadResult> = {}) {
    this.success = data.success ?? []
    this.failed = data.failed ?? []
  }
}

// === Download Types ===

export class PresignedUrlOptions {
  expires?: number

  constructor(data: Partial<PresignedUrlOptions> = {}) {
    if (data.expires !== undefined) this.expires = data.expires
  }
}

export class PresignedUrl {
  url: string
  expiresAt: number
  absoluteUrl: string

  constructor(data: Partial<PresignedUrl> = {}) {
    this.url = data.url ?? ''
    this.expiresAt = data.expiresAt ?? 0
    this.absoluteUrl = data.absoluteUrl ?? ''
  }
}

// === File Management Types ===

export class CopyOptions {
  sourceKey: string
  destinationKey: string
  sourceBucket?: string
  destinationBucket?: string

  constructor(data: Partial<CopyOptions> = {}) {
    this.sourceKey = data.sourceKey ?? ''
    this.destinationKey = data.destinationKey ?? ''
    if (data.sourceBucket !== undefined) this.sourceBucket = data.sourceBucket
    if (data.destinationBucket !== undefined) this.destinationBucket = data.destinationBucket
  }
}

export class MoveOptions {
  sourceKey: string
  destinationKey: string
  sourceBucket?: string
  destinationBucket?: string

  constructor(data: Partial<MoveOptions> = {}) {
    this.sourceKey = data.sourceKey ?? ''
    this.destinationKey = data.destinationKey ?? ''
    if (data.sourceBucket !== undefined) this.sourceBucket = data.sourceBucket
    if (data.destinationBucket !== undefined) this.destinationBucket = data.destinationBucket
  }
}

// === Delete Types ===

export class DeleteOptions {
  key: string
  bucket?: string

  constructor(data: Partial<DeleteOptions> = {}) {
    this.key = data.key ?? ''
    if (data.bucket !== undefined) this.bucket = data.bucket
  }
}

// === File Info Types ===

export class FileInfo {
  key: string
  fsize: number
  hash: string
  putTime: number
  mimeType: string
  type: string
  status: 'Enabled' | 'Disabled'
  storageClass?: string
  metadata?: Record<string, string>

  constructor(data: Partial<FileInfo> = {}) {
    this.key = data.key ?? ''
    this.fsize = data.fsize ?? 0
    this.hash = data.hash ?? ''
    this.putTime = data.putTime ?? 0
    this.mimeType = data.mimeType ?? ''
    this.type = data.type ?? ''
    this.status = data.status ?? 'Enabled'
    if (data.storageClass !== undefined) this.storageClass = data.storageClass
    if (data.metadata !== undefined) this.metadata = data.metadata
  }
}

export class FileListOptions {
  prefix?: string
  delimiter?: string
  marker?: string
  limit?: number

  constructor(data: Partial<FileListOptions> = {}) {
    if (data.prefix !== undefined) this.prefix = data.prefix
    if (data.delimiter !== undefined) this.delimiter = data.delimiter
    if (data.marker !== undefined) this.marker = data.marker
    if (data.limit !== undefined) this.limit = data.limit
  }
}

export class FileListResponse {
  items: FileInfo[]
  commonPrefixes: string[]
  marker?: string
  nextMarker?: string

  constructor(data: Partial<FileListResponse> = {}) {
    this.items = data.items ?? []
    this.commonPrefixes = data.commonPrefixes ?? []
    if (data.marker !== undefined) this.marker = data.marker
    if (data.nextMarker !== undefined) this.nextMarker = data.nextMarker
  }
}

// === Media Processing Types ===

export class ImageProcessOptions {
  key: string
  thumbnail?: {
    width?: number
    height?: number
    quality?: number
    format?: string
  }
  resize?: {
    width?: number
    height?: number
    quality?: number
    ignoreErr?: boolean
  }
  crop?: {
    width?: number
    height?: number
    gravity?: string
    x?: number
    y?: number
  }

  constructor(data: Partial<ImageProcessOptions> = {}) {
    this.key = data.key ?? ''
    if (data.thumbnail !== undefined) this.thumbnail = data.thumbnail
    if (data.resize !== undefined) this.resize = data.resize
    if (data.crop !== undefined) this.crop = data.crop
  }
}

export class VideoProcessOptions {
  key: string
  thumbnail?: {
    time?: number
    format?: string
    width?: number
    height?: number
  }

  constructor(data: Partial<VideoProcessOptions> = {}) {
    this.key = data.key ?? ''
    if (data.thumbnail !== undefined) this.thumbnail = data.thumbnail
  }
}

export class AudioProcessOptions {
  key: string

  constructor(data: Partial<AudioProcessOptions> = {}) {
    this.key = data.key ?? ''
  }
}

// === Storage Service Interfaces ===

/**
 * Main storage service interface with core operations only
 */
export interface IStorageService {
  /**
   * Get storage provider
   */
  readonly provider: StorageProvider
  readonly config: StorageConfig

  /**
   * Core operations
   */
  getUploadToken(options?: UploadOptions): Promise<string>
  uploadFile(file: UploadFile, options?: UploadOptions): Promise<FileUploadResponse>
  getDownloadUrl(key: string, options?: PresignedUrlOptions): string
  deleteFile(key: string): Promise<void>
}

/**
 * Storage service factory interface
 */
export interface IStorageServiceFactory {
  create(config: StorageConfig): IStorageService
  getProvider(provider: StorageProvider): IStorageService
  registerProvider(provider: StorageProvider, serviceClass: new (config: StorageConfig) => IStorageService): void
}