/**
 * AI模型工厂
 * 提供统一的模型访问接口
 */

import { OpenAIModel } from './openai'
import { OpenRouterModel } from './openrouter'
import { VolcengineModel } from './volcengine'
import { EvoLinkClient } from './evolink.ai'
import { IImageGenerationModel } from './image-generation.interface'

// 导出接口
export { IImageGenerationModel } from './image-generation.interface'

// 导出模型实例供直接使用
//质谱模型(兼容openai)
export const zhipuOpenaiModel = new OpenAIModel(process.env.ZHIPU_API_KEY || '', process.env.ZHIPU_BASE_URL || '')
// OpenRouter模型
export const openrouterModel = new OpenRouterModel(process.env.OPENROUTER_API_KEY || '')
// 火山引擎模型
export const volcengineModel = new VolcengineModel(process.env.VOLCENGINE_API_KEY || '')

// evolink.ai
export const evoLinkClient = new EvoLinkClient(process.env.EVOLINK_API_KEY || '')

// 图像生成模型映射
export const imageGenerationModels: Record<string, IImageGenerationModel> = {
  volcengine: volcengineModel,
  openrouter: openrouterModel,
  evolink: evoLinkClient
}

/**
 * 获取图像生成模型
 * @param provider 模型提供商
 * @returns 图像生成模型实例
 */
export function getImageGenerationModel(provider: string): IImageGenerationModel {
  const model = imageGenerationModels[provider]
  return model
}
