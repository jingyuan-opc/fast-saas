// AI聊天相关类型定义
import { createFrom } from '../utils/object'

// 统一的文本生成请求配置
export class TextGenerationConfig {
  constructor(
    public provider?: string,
    public model?: string,
    public temperature?: number,
    public maxTokens?: number,
    public topP?: number,
    public frequencyPenalty?: number,
    public presencePenalty?: number,
    public stop?: string[],
    public stream?: boolean
  ) { }

  static createFrom(data: any): TextGenerationConfig {
    return createFrom(TextGenerationConfig, data)
  }
}

// 统一的文本生成请求
export class TextGenerationRequest {
  constructor(
    public prompt: string,
    public config: TextGenerationConfig,
    //业务数据
    public metadata?: Record<string, any>
  ) { }

  static createFrom(data: any): TextGenerationRequest {
    return createFrom(TextGenerationRequest, data)
  }
}

// 统一的文本生成响应
export class TextGenerationResponse {
  constructor(
    public content: string,

    public metadata?: Record<string, any>
  ) { }

  static createFrom(data: any): TextGenerationResponse {
    return createFrom(TextGenerationResponse, data)
  }
}

// 图片生成请求配置
export class ImageGenerationConfig {
  // 图片生成模型
  provider?: string
  model?: string
  size?: string // 1K, 2K, 4K
  watermark?: boolean
  seed?: number
  max_images?: number
  constructor(
    provider?: string,
    model?: string,
    size?: string, // 1K, 2K, 4K
    watermark?: boolean,
    seed?: number,
    max_images?: number,
  ) {
    this.provider = provider
    this.model = model
    this.size = size
    this.watermark = watermark
    this.seed = seed
    this.max_images = max_images
  }

  static createFrom(data: any): ImageGenerationConfig {
    return createFrom(ImageGenerationConfig, data)
  }
}

// 图片生成请求
export class ImageGenerationRequest {
  prompt: string
  config: ImageGenerationConfig
  image?: string | string[] // 参考图片URL或URL列表
  metadata?: Record<string, any>
  constructor(
    prompt: string,
    config: ImageGenerationConfig,
    image?: string | string[], // 参考图片URL或URL列表
    metadata?: Record<string, any>
  ) {
    this.prompt = prompt
    this.config = config
    this.image = image
    this.metadata = metadata

  }

  static createFrom(data: any): ImageGenerationRequest {
    return createFrom(ImageGenerationRequest, data)
  }
}

// 图片生成响应中的单个图片项
export class ImageItem {
  url: string
  size?: string
  constructor(
    url: string,
    size?: string
  ) {
    this.url = url
    this.size = size
  }

  static createFrom(data: any): ImageItem {
    return createFrom(ImageItem, data)
  }
}


// 图片生成响应
export class ImageGenerationResponse {
  public data: ImageItem[]
  constructor(data: ImageItem[]) {
    this.data = data
  }

  static createFrom(data: any): ImageGenerationResponse {
    return createFrom(ImageGenerationResponse, data)
  }
}

