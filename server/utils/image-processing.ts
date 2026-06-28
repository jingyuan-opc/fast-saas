/**
 * 图片处理工具类
 * 提供图片下载、缩略图生成、云存储上传等功能
 * 可在多个任务处理器中复用
 */

import sharp from 'sharp'
import https from 'https'
import http from 'http'
import { URL } from 'url'
import { StorageService } from '@@/server/support/storage/storage.service'
import { UploadFile, FileUploadResponse } from '~~/server/types/storage'
import { logger } from '@@/server/utils/logger'

export interface ImageProcessingOptions {
  /** 是否生成缩略图 */
  generateThumbnail?: boolean
  /** 缩略图宽度 */
  thumbnailWidth?: number
  /** 缩略图高度 */
  thumbnailHeight?: number
  /** 缩略图质量 (1-100) */
  thumbnailQuality?: number
  /** 图片质量 (1-100) */
  imageQuality?: number
  /** 存储路径前缀 */
  storagePrefix?: string
  /** 文件名格式 */
  filenameFormat?: 'timestamp' | 'uuid'
}

export interface ProcessedImageResult {
  /** 原始图片信息 */
  original: FileUploadResponse
  /** 缩略图信息（如果生成） */
  thumbnail?: FileUploadResponse

}

export class ImageProcessingService {
  private static instance: ImageProcessingService

  static getInstance(): ImageProcessingService {
    if (!ImageProcessingService.instance) {
      ImageProcessingService.instance = new ImageProcessingService()
    }
    return ImageProcessingService.instance
  }

  /**
   * 从不同格式的输入获取图片Buffer
   * 支持 http/https 链接和 base64 编码
   */
  async getImageBuffer(input: string): Promise<Buffer> {
    // 如果是 base64 编码
    if (input.startsWith('data:image/')) {
      const base64Data = input.split(',')[1]
      if (!base64Data) {
        throw new Error('Invalid base64 image format')
      }
      return Buffer.from(base64Data, 'base64')
    }
    
    // 如果是 http/https 链接
    if (input.startsWith('http://') || input.startsWith('https://')) {
      return this.downloadImageFromUrl(input)
    }
    
    // 如果是相对路径或其他格式
    throw new Error(`Unsupported image input format: ${input}`)
  }

  /**
   * 从URL下载图片到Buffer
   */
  async downloadImageFromUrl(imageUrl: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const protocol = imageUrl.startsWith('https') ? https : http

      protocol.get(imageUrl, (response) => {
        // 处理重定向
        if (response.statusCode === 301 || response.statusCode === 302) {
          const location = response.headers.location
          if (location) {
            return this.downloadImageFromUrl(location).then(resolve).catch(reject)
          }
        }

        if (response.statusCode !== 200) {
          return reject(new Error(`Failed to download image: HTTP ${response.statusCode}`))
        }

        const chunks: Buffer[] = []
        response.on('data', (chunk) => {
          chunks.push(chunk)
        })

        response.on('end', () => {
          const buffer = Buffer.concat(chunks)
          resolve(buffer)
        })

        response.on('error', reject)
      }).on('error', reject)
    })
  }

  /**
   * 获取图片信息
   */
  async getImageInfo(imageBuffer: Buffer): Promise<{
    width: number
    height: number
    format: string
    size: number
  }> {
    try {
      const metadata = await sharp(imageBuffer).metadata()
      return {
        width: metadata.width || 0,
        height: metadata.height || 0,
        format: metadata.format || 'jpeg',
        size: imageBuffer.length
      }
    } catch (error) {
      logger.error('Failed to get image info:', error)
      throw new Error(`Failed to get image info: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * 生成缩略图
   */
  async generateThumbnail(
    imageBuffer: Buffer,
    options: {
      width?: number
      height?: number
      quality?: number
      format?: string
    } = {}
  ): Promise<Buffer> {
    try {
      const {
        width = 200,
        height = 200,
        quality = 80,
        format = 'jpeg'
      } = options

      let processor = sharp(imageBuffer)

      // 调整大小，保持宽高比
      processor = processor.resize(width, height, {
        fit: 'cover',
        position: 'center'
      })

      // 根据格式输出
      switch (format) {
        case 'png':
          processor = processor.png({ quality })
          break
        case 'webp':
          processor = processor.webp({ quality })
          break
        case 'jpeg':
        default:
          processor = processor.jpeg({ quality })
          break
      }

      return await processor.toBuffer()
    } catch (error) {
      logger.error('Failed to generate thumbnail:', error)
      throw new Error(`Failed to generate thumbnail: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * 优化图片（压缩、格式转换等）
   */
  async optimizeImage(
    imageBuffer: Buffer,
    options: {
      quality?: number
      format?: 'jpeg' | 'png' | 'webp'
      maxWidth?: number
      maxHeight?: number
    } = {}
  ): Promise<Buffer> {
    try {
      const {
        quality = 85,
        format = 'jpeg',
        maxWidth = 2048,
        maxHeight = 2048
      } = options

      let processor = sharp(imageBuffer)

      // 如果图片尺寸过大，先缩小
      const metadata = await processor.metadata()
      if (metadata.width && metadata.width > maxWidth) {
        processor = processor.resize(maxWidth, null, {
          fit: 'inside',
          withoutEnlargement: true
        })
      }
      if (metadata.height && metadata.height > maxHeight) {
        processor = processor.resize(null, maxHeight, {
          fit: 'inside',
          withoutEnlargement: true
        })
      }

      // 根据格式输出
      switch (format) {
        case 'png':
          processor = processor.png({ quality })
          break
        case 'webp':
          processor = processor.webp({ quality })
          break
        case 'jpeg':
        default:
          processor = processor.jpeg({ quality })
          break
      }

      return await processor.toBuffer()
    } catch (error) {
      logger.error('Failed to optimize image:', error)
      throw new Error(`Failed to optimize image: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * 生成文件名
   */
  private generateFilename(
    path: string,
    format: string,
    filenameFormat: 'timestamp' | 'uuid' = 'timestamp'
  ): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2)

    let filename: string
    switch (filenameFormat) {
      case 'uuid':
        filename = crypto.randomUUID()
        break

      case 'timestamp':
      default:
        filename = `${timestamp}-${random}`
        break
    }

    return `${path}${filename}.${format}`
  }

  /**
   * 上传图片到云存储
   */
  async uploadToCloudStorage(
    imageBuffer: Buffer,
    filename: string,
    mimeType?: string
  ): Promise<FileUploadResponse> {
    try {
      const uploadFile = new UploadFile({
        file: imageBuffer,
        name: filename,
        size: imageBuffer.length,
        type: mimeType
      })

      const result = await StorageService.instance().uploadFile(uploadFile, {
        key: filename,
        mimeType: mimeType
      })


      return result
    } catch (error) {
      logger.error('Failed to upload image to cloud storage:', error)
      throw new Error(`Failed to upload image`)
    }
  }

  /**
   * 处理单个图片（支持 http/https 链接和 base64 编码）
   * 下载、优化、生成缩略图、上传
   */
  async processImage(
    imageUrl: string,
    options: ImageProcessingOptions = {}
  ): Promise<ProcessedImageResult> {

    const {
      generateThumbnail = true,
      thumbnailWidth = 350,
      thumbnailHeight = 400,
      thumbnailQuality = 85,
      imageQuality = 85,
      storagePrefix = 'ai-generated-images',
      filenameFormat = 'timestamp'
    } = options

    logger.info('Starting image processing')

    // 1. 从不同格式的输入获取图片Buffer
    const imageBuffer = await this.getImageBuffer(imageUrl)

    logger.info('Getting image info')
    // 2. 获取图片信息
    const imageInfo = await this.getImageInfo(imageBuffer)

    // 3. 优化原始图片
    // const optimizedBuffer = await this.optimizeImage(imageBuffer, {
    //   quality: imageQuality,
    //   format: 'jpeg'
    // })
    logger.info('uploading origin image to cloud')
    // 4. 上传原始图片
    const originalFilename = this.generateFilename(
      storagePrefix,
      imageInfo.format,
      filenameFormat
    )
    const originalUploadResult = await this.uploadToCloudStorage(
      imageBuffer,
      originalFilename
    )
     logger.info('upload image to cloud storage successfully', originalUploadResult)

    const result: ProcessedImageResult = {
      original: originalUploadResult
    }

    // 5. 生成并上传缩略图
    if (generateThumbnail) {
       logger.info('uploading thumbnail image to cloud')
      const thumbnailBuffer = await this.generateThumbnail(imageBuffer, {
        width: thumbnailWidth,
        height: thumbnailHeight,
        quality: thumbnailQuality,
        format: imageInfo.format,
      })

      const thumbnailFilename = this.generateFilename(
        storagePrefix + "thumbnail_",
        imageInfo.format,
        filenameFormat
      )
      const thumbnailUploadResult = await this.uploadToCloudStorage(
        thumbnailBuffer,
        thumbnailFilename

      )
       logger.info('upload thumbnail image to cloud storage successfully', thumbnailUploadResult)

      result.thumbnail = thumbnailUploadResult
    }

    logger.info(`Image processing completed`)

    return result

  }

  /**
   * 批量处理图片（支持 http/https 链接和 base64 编码）
   */
  async processImages(
    imageUrls: string[],
    options: ImageProcessingOptions = {}
  ): Promise<ProcessedImageResult[]> {
    const results: ProcessedImageResult[] = []

    logger.info('Starting batch image processing', {
      imageCount: imageUrls.length
    })

    for (let i = 0; i < imageUrls.length; i++) {
      try {
        const result = await this.processImage(imageUrls[i], options)
        results.push(result)


      } catch (error) {
        logger.error(`Failed to process image ${i + 1}/${imageUrls.length}:`, error)
        // 继续处理其他图片，不中断整个批次
      }
    }

    return results
  }
}

// 导出单例实例
export const imageProcessingService = ImageProcessingService.getInstance()