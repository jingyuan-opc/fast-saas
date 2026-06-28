/**
 * 水印去除工具类
 * 提供多种水印去除算法，支持局部模糊、图像修复等方法
 * 注意：去除他人作品的水印可能涉及版权侵权，请确保有合法使用权限
 */

// @ts-ignore - sharp default import issue in some environments
import sharp from 'sharp'
import { logger } from '~~/server/utils/logger'

export interface WatermarkRegion {
  /** x坐标 */
  x: number
  /** y坐标 */
  y: number
  /** 水印区域宽度 */
  width: number
  /** 水印区域高度 */
  height: number
  /** 坐标原点，默认为 'top-left' */
  origin?: 'top-left' | 'bottom-right'
}

export interface WatermarkRemovalOptions {
  /** 水印去除方法 */
  method?: 'blur' | 'inpaint' | 'pixelate' | 'color-match'
  /** 模糊半径（用于blur方法） */
  blurRadius?: number
  /** 像素化大小（用于pixelate方法） */
  pixelSize?: number
  /** 颜色匹配容差（用于color-match方法） */
  colorTolerance?: number
  /** 是否保持边缘平滑 */
  smoothEdges?: boolean
  /** 输出质量 (1-100) */
  quality?: number
  /** 输出格式 */
  format?: 'jpeg' | 'png' | 'webp'
}

export interface WatermarkRemovalResult {
  /** 处理后的图片Buffer */
  imageBuffer: Buffer
  /** 处理信息 */
  metadata: {
    width: number
    height: number
    format: string
    size: number
  }
  /** 处理参数 */
  processingInfo: {
    method: string
    regions: WatermarkRegion[]
    normalizedRegions: WatermarkRegion[]
    options: Partial<WatermarkRemovalOptions>
  }
}

export class WatermarkRemoverService {
  private static instance: WatermarkRemoverService

  static getInstance(): WatermarkRemoverService {
    if (!WatermarkRemoverService.instance) {
      WatermarkRemoverService.instance = new WatermarkRemoverService()
    }
    return WatermarkRemoverService.instance
  }

  /**
   * 将不同原点的区域坐标标准化为左上角坐标系
   */
  private normalizeRegion(
    region: WatermarkRegion,
    imageWidth: number,
    imageHeight: number
  ): WatermarkRegion {
    if (!region.origin || region.origin === 'top-left') {
      return { ...region, origin: 'top-left' }
    }

    if (region.origin === 'bottom-right') {
      return {
        x: imageWidth - region.x - region.width,
        y: imageHeight - region.y - region.height,
        width: region.width,
        height: region.height,
        origin: 'top-left'
      }
    }

    return region
  }

  /**
   * 验证水印区域是否在图片范围内
   */
  private validateRegion(
    region: WatermarkRegion,
    imageWidth: number,
    imageHeight: number
  ): void {
    if (region.x < 0 || region.y < 0) {
      throw new Error(`Watermark region coordinates cannot be negative: x=${region.x}, y=${region.y}`)
    }

    if (region.x + region.width > imageWidth) {
      throw new Error(`Watermark region extends beyond image width: ${region.x} + ${region.width} > ${imageWidth}`)
    }

    if (region.y + region.height > imageHeight) {
      throw new Error(`Watermark region extends beyond image height: ${region.y} + ${region.height} > ${imageHeight}`)
    }
  }

  /**
   * 使用高斯模糊去除水印，带边缘羽化效果
   */
  private async removeWithBlur(
    imageBuffer: Buffer,
    regions: WatermarkRegion[],
    options: WatermarkRemovalOptions,
    metadata: any
  ): Promise<Buffer> {
    const { blurRadius = 20, quality = 85, format = 'jpeg' } = options
    
    // 基础图片
    let processor = sharp(imageBuffer)
    const composites: any[] = []

    for (const region of regions) {
      const rx = Math.round(region.x)
      const ry = Math.round(region.y)
      const rw = Math.round(region.width)
      const rh = Math.round(region.height)

      // 1. 提取区域并模糊
      const blurredPart = await sharp(imageBuffer)
        .extract({ left: rx, top: ry, width: rw, height: rh })
        .blur(blurRadius)
        .toBuffer()

      // 2. 创建羽化遮罩 (Mask)
      // 减小羽化范围，确保中心部分完全覆盖水印
      const featherSize = Math.floor(Math.min(rw, rh) / 6)
      const svgMask = Buffer.from(
        `<svg width="${rw}" height="${rh}">
          <rect x="0" y="0" width="${rw}" height="${rh}" fill="black" />
          <rect x="${featherSize}" y="${featherSize}" width="${Math.max(1, rw - featherSize * 2)}" height="${Math.max(1, rh - featherSize * 2)}" fill="white" filter="blur(${featherSize / 2}px)" />
        </svg>`
      )

      // 3. 将模糊块与遮罩结合
      // 我们先将模糊块加载，然后复合遮罩，遮罩使用 'dest-in' 混合模式来保留 alpha
      const featheredBlurredPart = await sharp(blurredPart)
        .composite([{
          input: svgMask,
          blend: 'dest-in'
        }])
        .png()
        .toBuffer()

      composites.push({
        input: featheredBlurredPart,
        left: rx,
        top: ry
      })
    }

    processor = processor.composite(composites)

    if (format === 'png') {
      processor = processor.png()
    } else if (format === 'webp') {
      processor = processor.webp({ quality })
    } else {
      processor = processor.jpeg({ quality })
    }

    return await processor.toBuffer()
  }

  /**
   * 使用像素化方法去除水印
   */
  private async removeWithPixelate(
    imageBuffer: Buffer,
    regions: WatermarkRegion[],
    options: WatermarkRemovalOptions,
    metadata: any
  ): Promise<Buffer> {
    const { pixelSize = 8, quality = 85, format = 'jpeg' } = options

    const { data, info } = await sharp(imageBuffer).raw().toBuffer({ resolveWithObject: true })
    const processedData = Buffer.from(data)

    for (const region of regions) {
      for (let y = Math.round(region.y); y < Math.round(region.y + region.height); y += pixelSize) {
        for (let x = Math.round(region.x); x < Math.round(region.x + region.width); x += pixelSize) {
          const blockWidth = Math.min(pixelSize, Math.round(region.x + region.width) - x)
          const blockHeight = Math.min(pixelSize, Math.round(region.y + region.height) - y)

          let r = 0, g = 0, b = 0, a = 0
          let pixelCount = 0

          for (let by = y; by < y + blockHeight; by++) {
            for (let bx = x; bx < x + blockWidth; bx++) {
              if (by >= info.height || bx >= info.width) continue
              const index = (by * info.width + bx) * info.channels
              r += processedData[index]
              g += processedData[index + 1]
              b += processedData[index + 2]
              if (info.channels > 3) a += processedData[index + 3]
              pixelCount++
            }
          }

          if (pixelCount > 0) {
            r = Math.round(r / pixelCount)
            g = Math.round(g / pixelCount)
            b = Math.round(b / pixelCount)
            a = Math.round(a / pixelCount)

            for (let by = y; by < y + blockHeight; by++) {
              for (let bx = x; bx < x + blockWidth; bx++) {
                if (by >= info.height || bx >= info.width) continue
                const index = (by * info.width + bx) * info.channels
                processedData[index] = r
                processedData[index + 1] = g
                processedData[index + 2] = b
                if (info.channels > 3) processedData[index + 3] = a
              }
            }
          }
        }
      }
    }

    let processor = sharp(processedData, {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels
      }
    })

    if (format === 'png') {
      processor = processor.png()
    } else if (format === 'webp') {
      processor = processor.webp({ quality })
    } else {
      processor = processor.jpeg({ quality })
    }

    return await processor.toBuffer()
  }

  /**
   * 使用颜色匹配方法去除水印
   */
  private async removeWithColorMatch(
    imageBuffer: Buffer,
    regions: WatermarkRegion[],
    options: WatermarkRemovalOptions,
    metadata: any
  ): Promise<Buffer> {
    const { colorTolerance = 30, quality = 85, format = 'jpeg' } = options

    const { data, info } = await sharp(imageBuffer).raw().toBuffer({ resolveWithObject: true })
    const processedData = Buffer.from(data)

    for (const region of regions) {
      const edgePixels: number[][] = []
      const rx = Math.round(region.x)
      const ry = Math.round(region.y)
      const rw = Math.round(region.width)
      const rh = Math.round(region.height)

      for (let x = rx; x < rx + rw; x++) {
        if (x >= info.width) continue
        if (ry > 0) {
          const index = ((ry - 1) * info.width + x) * info.channels
          edgePixels.push([data[index], data[index + 1], data[index + 2], info.channels > 3 ? data[index + 3] : 255])
        }
        if (ry + rh < info.height) {
          const index = ((ry + rh) * info.width + x) * info.channels
          edgePixels.push([data[index], data[index + 1], data[index + 2], info.channels > 3 ? data[index + 3] : 255])
        }
      }

      for (let y = ry; y < ry + rh; y++) {
        if (y >= info.height) continue
        if (rx > 0) {
          const index = (y * info.width + rx - 1) * info.channels
          edgePixels.push([data[index], data[index + 1], data[index + 2], info.channels > 3 ? data[index + 3] : 255])
        }
        if (rx + rw < info.width) {
          const index = (y * info.width + rx + rw) * info.channels
          edgePixels.push([data[index], data[index + 1], data[index + 2], info.channels > 3 ? data[index + 3] : 255])
        }
      }

      if (edgePixels.length === 0) continue

      const avgColor = edgePixels.reduce((acc, pixel) => {
        acc[0] += pixel[0]
        acc[1] += pixel[1]
        acc[2] += pixel[2]
        acc[3] += pixel[3]
        return acc
      }, [0, 0, 0, 0]).map(sum => Math.round(sum / edgePixels.length))

      for (let y = ry; y < ry + rh; y++) {
        if (y >= info.height) continue
        for (let x = rx; x < rx + rw; x++) {
          if (x >= info.width) continue
          const index = (y * info.width + x) * info.channels
          const currentDiff = Math.abs(data[index] - avgColor[0]) +
                            Math.abs(data[index + 1] - avgColor[1]) +
                            Math.abs(data[index + 2] - avgColor[2])

          if (currentDiff > colorTolerance) {
            processedData[index] = avgColor[0]
            processedData[index + 1] = avgColor[1]
            processedData[index + 2] = avgColor[2]
            if (info.channels > 3) processedData[index + 3] = avgColor[3]
          }
        }
      }
    }

    let processor = sharp(processedData, {
      raw: {
        width: info.width,
        height: info.height,
        channels: info.channels
      }
    })

    if (format === 'png') {
      processor = processor.png()
    } else if (format === 'webp') {
      processor = processor.webp({ quality })
    } else {
      processor = processor.jpeg({ quality })
    }

    return await processor.toBuffer()
  }

  /**
   * 去除图片中的水印
   */
  async removeWatermark(
    imageBuffer: Buffer,
    regions: WatermarkRegion[],
    options: WatermarkRemovalOptions = {}
  ): Promise<WatermarkRemovalResult> {
    try {
      const {
        method = 'blur',
        quality = 85,
        format = 'jpeg'
      } = options

      const image = sharp(imageBuffer).rotate()
      const metadata = await image.metadata()
      const width = metadata.width || 0
      const height = metadata.height || 0
      const rotatedBuffer = await image.toBuffer()

      const normalizedRegions = regions.map(region => 
        this.normalizeRegion(region, width, height)
      )

      normalizedRegions.forEach(region => {
        this.validateRegion(region, width, height)
      })

      logger.info('Starting watermark removal', {
        method,
        regionsCount: normalizedRegions.length,
        imageSize: `${width}x${height}`
      })

      let processedBuffer: Buffer

      switch (method) {
        case 'blur':
          processedBuffer = await this.removeWithBlur(rotatedBuffer, normalizedRegions, options, metadata)
          break
        case 'pixelate':
          processedBuffer = await this.removeWithPixelate(rotatedBuffer, normalizedRegions, options, metadata)
          break
        case 'color-match':
          processedBuffer = await this.removeWithColorMatch(rotatedBuffer, normalizedRegions, options, metadata)
          break
        case 'inpaint':
          logger.warn('Inpainting method not fully implemented, falling back to blur')
          processedBuffer = await this.removeWithBlur(rotatedBuffer, normalizedRegions, { ...options, blurRadius: 2 }, metadata)
          break
        default:
          throw new Error(`Unsupported watermark removal method: ${method}`)
      }

      const processedMetadata = await sharp(processedBuffer).metadata()

      const result: WatermarkRemovalResult = {
        imageBuffer: processedBuffer,
        metadata: {
          width: processedMetadata.width || 0,
          height: processedMetadata.height || 0,
          format: processedMetadata.format || format,
          size: processedBuffer.length
        },
        processingInfo: {
          method,
          regions: regions,
          normalizedRegions: normalizedRegions,
          options
        }
      }

      return result

    } catch (error: any) {
      logger.error('Watermark removal error:', error)
      throw error
    }
  }
}

export const watermarkRemoverService = WatermarkRemoverService.getInstance()
