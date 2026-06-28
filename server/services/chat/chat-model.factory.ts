/**
 * LangChain ChatModel 统一工厂
 * 根据模型供应商和模型名称获取对应的 LangChain ChatModel 实例
 * 支持：openai、anthropic、google、openrouter、deepseek、zhipuai、minimax、moonshot、qwen
 *
 * @example
 * ```typescript
 * // 方式1：直接创建（已知 API Key）
 * import { createChatModel } from '~~/server/services/chat/chat-model.factory'
 *
 * const model = createChatModel('openai', 'gpt-4o', 'sk-xxx', {
 *   temperature: 0.7,
 *   maxTokens: 4096
 * })
 * const response = await model.invoke('Hello!')
 *
 * // 方式2：从数据库配置创建
 * import { createChatModelFromProvider } from '~~/server/services/chat/chat-model.factory'
 *
 * const model = await createChatModelFromProvider(1, 'gpt-4o', {
 *   temperature: 0.7
 * })
 * const response = await model.invoke('Hello!')
 * ```
 */

import { ChatOpenAI } from '@langchain/openai'
import { ChatAnthropic } from '@langchain/anthropic'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { AiProviderType } from '~~/shared/types/ai-provider'
import { ValidateError } from '~~/server/utils/error'

/**
 * ChatModel 配置选项
 */
export interface ChatModelOptions {
  /** 模型名称 */
  modelName: string
  /** API Key（可选，不传则使用数据库配置） */
  apiKey?: string
  /** 基础 URL（可选，不传则使用数据库配置或默认值） */
  baseUrl?: string
  /** 温度参数 (0-2)，默认 0.7 */
  temperature?: number
  /** 最大输出 token 数，默认 4096 */
  maxTokens?: number
  /** 超时时间（毫秒），默认 60000 */
  timeout?: number
  /** 是否启用流式输出，默认 false */
  streaming?: boolean
  /** 其他额外配置（传递给具体的模型类） */
  [key: string]: any
}

/**
 * 供应商配置信息（从数据库获取）
 */
export interface ProviderConfig {
  provider: AiProviderType
  apiKey: string
  baseUrl?: string
}

/**
 * 供应商默认 BaseURL 映射
 */
const DEFAULT_BASE_URLS: Record<AiProviderType, string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  google: 'https://generativelanguage.googleapis.com/v1beta',
  openrouter: 'https://openrouter.ai/api/v1',
  deepseek: 'https://api.deepseek.com/v1',
  zhipuai: 'https://open.bigmodel.cn/api/paas/v4',
  minimax: 'https://api.minimax.chat/v1',
  moonshot: 'https://api.moonshot.cn/v1',
  qwen: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
}

/**
 * 支持 OpenAI 兼容 API 的供应商
 * 这些供应商都可以使用 ChatOpenAI 类，只需配置不同的 baseURL
 */
const OPENAI_COMPATIBLE_PROVIDERS: AiProviderType[] = [
  'openai',
  'openrouter',
  'deepseek',
  'zhipuai',
  'minimax',
  'moonshot',
  'qwen',
]

/**
 * ChatModel 工厂类
 * 统一创建和管理不同供应商的 ChatModel 实例
 */
export class ChatModelFactory {
  /**
   * 创建 ChatModel 实例
   * @param providerType 供应商类型
   * @param options 配置选项
   * @returns ChatModel 实例
   */
  static createChatModel(
    providerType: AiProviderType,
    options: ChatModelOptions
  ): BaseChatModel {
    const { modelName, apiKey, baseUrl, temperature, maxTokens, timeout, ...extraOptions } = options

    // 验证必要参数
    if (!modelName) {
      throw new ValidateError('模型名称不能为空')
    }

    // 获取默认 baseUrl
    const defaultBaseUrl = DEFAULT_BASE_URLS[providerType]
    const effectiveBaseUrl = baseUrl || defaultBaseUrl

    switch (providerType) {
      
      case 'anthropic':
        return this.createAnthropicModel({
          modelName,
          apiKey: apiKey!,
          baseUrl: effectiveBaseUrl,
          temperature,
          maxTokens,
          timeout,
          ...extraOptions,
        })

      case 'google':
        return this.createGoogleModel({
          modelName,
          apiKey: apiKey!,
          temperature,
          maxTokens,
          timeout,
          ...extraOptions,
        })

      default:
        return this.createOpenAICompatibleModel(providerType, {
          modelName,
          apiKey: apiKey!,
          baseUrl: effectiveBaseUrl,
          temperature,
          maxTokens,
          timeout,
          ...extraOptions,
        })
    }
  }

  /**
   * 创建 OpenAI 兼容的 ChatModel
   * 支持：OpenAI、OpenRouter、DeepSeek、智谱AI、MiniMax、Moonshot、通义千问
   */
  private static createOpenAICompatibleModel(
    providerType: AiProviderType,
    options: ChatModelOptions & { apiKey: string; baseUrl: string }
  ): ChatOpenAI {
    const { modelName, apiKey, baseUrl, temperature, maxTokens, timeout, ...extraOptions } = options

    if (!apiKey) {
      throw new ValidateError(`${providerType} API Key 不能为空`)
    }

    const config: ConstructorParameters<typeof ChatOpenAI>[0] = {
      modelName,
      apiKey: apiKey,
      temperature: temperature ?? 0.7,
      maxTokens: maxTokens ?? 4096,
      timeout: timeout ?? 60000,
      configuration: {
        baseURL: baseUrl,
      },
      ...extraOptions,
    }

    // OpenRouter 特殊配置
    if (providerType === 'openrouter') {
      config.configuration = {
        ...config.configuration,
        defaultHeaders: {
          'HTTP-Referer': process.env.NUXT_PUBLIC_SITE_URL || 'https://fast-saas.com',
          'X-Title': 'Fast SaaS',
        },
      }
    }

    return new ChatOpenAI(config)
  }

  /**
   * 创建 Anthropic ChatModel
   */
  private static createAnthropicModel(
    options: ChatModelOptions & { apiKey: string; baseUrl?: string }
  ): ChatAnthropic {
    const { modelName, apiKey, baseUrl, temperature, maxTokens, timeout, ...extraOptions } = options

    if (!apiKey) {
      throw new ValidateError('Anthropic API Key 不能为空')
    }

    const config: ConstructorParameters<typeof ChatAnthropic>[0] = {
      modelName,
      anthropicApiKey: apiKey,
      temperature: temperature ?? 0.7,
      maxTokens: maxTokens ?? 4096,
      ...extraOptions,
    }

    // 如果配置了自定义 baseUrl（如使用代理）
    if (baseUrl && baseUrl !== DEFAULT_BASE_URLS.anthropic) {
      config.clientOptions = {
        baseURL: baseUrl,
      }
    }

    return new ChatAnthropic(config)
  }

  /**
   * 创建 Google Generative AI ChatModel
   */
  private static createGoogleModel(
    options: ChatModelOptions & { apiKey: string }
  ): ChatGoogleGenerativeAI {
    const { modelName, apiKey, temperature, maxTokens, timeout, ...extraOptions } = options

    if (!apiKey) {
      throw new ValidateError('Google API Key 不能为空')
    }

    const config: ConstructorParameters<typeof ChatGoogleGenerativeAI>[0] = {
      model: modelName,
      apiKey,
      maxOutputTokens: maxTokens ?? 8192,
      ...extraOptions,
    }

    // Google 模型使用不同的参数名
    if (temperature !== undefined) {
      config.temperature = temperature
    }

    return new ChatGoogleGenerativeAI(config)
  }

  /**
   * 获取供应商默认 BaseURL
   */
  static getDefaultBaseUrl(providerType: AiProviderType): string {
    return DEFAULT_BASE_URLS[providerType]
  }

  /**
   * 检查供应商是否支持 OpenAI 兼容 API
   */
  static isOpenAICompatible(providerType: AiProviderType): boolean {
    return OPENAI_COMPATIBLE_PROVIDERS.includes(providerType)
  }

  /**
   * 获取所有支持的供应商类型
   */
  static getSupportedProviders(): AiProviderType[] {
    return Object.keys(DEFAULT_BASE_URLS) as AiProviderType[]
  }
}

/**
 * 从数据库获取供应商配置并创建 ChatModel
 * @param providerType 供应商标识（如 openai、anthropic、deepseek 等）
 * @param modelName 模型名称
 */
export async function createChatModelFromProvider(
  providerType: AiProviderType,
  modelName: string
): Promise<BaseChatModel> {
  const { adminAiProviderService } = await import('~~/server/services/admin/ai-provider.service')
  const provider = await adminAiProviderService.getProviderByType(providerType)
  
  const apiKey = provider.apiKey
  const baseUrl = provider.baseUrl || DEFAULT_BASE_URLS[providerType]

  return ChatModelFactory.createChatModel(providerType, {
    modelName,
    apiKey,
    baseUrl,
  })
}

/**
 * 根据供应商类型和模型名称快速创建 ChatModel
 * 适用于已知 API Key 的场景
 */
export function createChatModel(
  providerType: AiProviderType,
  modelName: string,
  apiKey: string,
  options: Omit<ChatModelOptions, 'modelName' | 'apiKey'> = {}
): BaseChatModel {
  return ChatModelFactory.createChatModel(providerType, {
    modelName,
    apiKey,
    ...options,
  })
}

// 导出工厂实例和类型
export default ChatModelFactory
