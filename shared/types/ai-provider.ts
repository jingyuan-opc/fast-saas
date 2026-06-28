/**
 * AI供应商配置相关类型定义
 */

// 模型供应商类型
export type AiProviderType = string|'openai' | 'anthropic' | 'google' | 'openrouter' | 'deepseek' | 'zhipuai' | 'minimax' | 'moonshot' | 'qwen'

// 输入类型
export type AiModelInputType = 'text' | 'image' | 'video' | 'audio' | 'multimodal'

// 输出类型
export type AiModelOutputType = 'text' | 'image' | 'video' | 'audio' | 'embedding'

// 模型状态
export type AiProviderStatus = 'active' | 'inactive'

// 单个模型配置信息
export interface AiModelConfig {
  name: string // 模型名称，  displayName: string // 显示名称
  inputType: AiModelInputType
  outputType: AiModelOutputType
  defaultTemperature?: number
  defaultMaxTokens?: number
  supportsStreaming?: 'yes' | 'no'
}

// AI供应商完整信息（用于后台管理）
export class AiProviderInfo {
  id: number = 0
  provider: AiProviderType = 'openai'
  displayName: string = ''
  baseUrl?: string
  apiKey?: string
  extraConfig?: Record<string, any>
  models: string[] = [] // 只存储模型名称数组  status: AiProviderStatus = 'active'
  sortOrder: number = 0
  createdAt?: Date
  updatedAt?: Date
}

// 创建供应商请求参数
export class CreateAiProviderRequest {
  provider: AiProviderType = 'openai'
  displayName: string = ''
  baseUrl?: string
  apiKey?: string
  extraConfig?: Record<string, any>
  models?: string[]
  sortOrder?: number
}

// 更新供应商请求参数
export class UpdateAiProviderRequest {
  displayName?: string
  baseUrl?: string
  apiKey?: string
  extraConfig?: Record<string, any>
  models?: string[]
  sortOrder?: number
}

// 供应商基础信息（用于前台选择）
export class AiProviderBasic {
  id: number = 0
  provider: AiProviderType = 'openai'
  displayName: string = ''
  models: string[] = []
}

// 供应商选项（用于下拉选择）
export const AI_PROVIDER_OPTIONS: Array<{ value: AiProviderType; label: string; defaultBaseUrl: string }> = [
  { value: 'openai', label: 'OpenAI', defaultBaseUrl: 'https://api.openai.com/v1' },
  { value: 'anthropic', label: 'Anthropic', defaultBaseUrl: 'https://api.anthropic.com/v1' },
  { value: 'google', label: 'Google AI', defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta' },
  { value: 'openrouter', label: 'OpenRouter', defaultBaseUrl: 'https://openrouter.ai/api/v1' },
  { value: 'deepseek', label: 'DeepSeek', defaultBaseUrl: 'https://api.deepseek.com/v1' },
  { value: 'zhipuai', label: '智谱AI', defaultBaseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { value: 'minimax', label: 'MiniMax', defaultBaseUrl: 'https://api.minimax.chat/v1' },
  { value: 'moonshot', label: 'Moonshot', defaultBaseUrl: 'https://api.moonshot.cn/v1' },
  { value: 'qwen', label: '通义千问', defaultBaseUrl: 'https://dashscope.aliyuncs.com/api/v1' },
]

// 默认模型配置（包含完整的模型信息）
export const DEFAULT_PROVIDER_MODELS: Record<AiProviderType, AiModelConfig[]> = {
  openai: [
    { name: 'gpt-4o', displayName: 'GPT-4o', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
       { name: 'gpt-4', displayName: 'GPT-4', inputType: 'text', outputType: 'text', defaultTemperature: 1, defaultMaxTokens: 65536, supportsStreaming: 'yes' }
  ],
  anthropic: [
    { name: 'claude-sonnet-4.5', displayName: 'Claude Sonnet 4.5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'claude-opus-4.6', displayName: 'Claude Opus 4.6', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' }
  ],
  google: [
    { name: 'gemini-3.1-flash', displayName: 'Gemini 3.1 Flash', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 8192, supportsStreaming: 'yes' },
    { name: 'gemini-3.1-pro', displayName: 'Gemini3.1 Pro', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 8192, supportsStreaming: 'yes' },
  ],
  openrouter: [
    { name: 'openai/gpt-4o', displayName: 'OpenAI GPT-4o', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'anthropic/claude-sonnet-4.5', displayName: 'Anthropic Claude Sonnet 4.5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'google/gemini-3.1-flash', displayName: 'Google Gemini 3.1 Flash', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 8192, supportsStreaming: 'yes' },
  ],
  deepseek: [
    { name: 'deepseek-chat', displayName: 'DeepSeek Chat', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'deepseek-reasoner', displayName: 'DeepSeek Reasoner', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
  ],
  zhipuai: [
    { name: 'glm-5', displayName: 'GLM-5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'glm-4.7', displayName: 'GLM-4.7', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'glm-4.7-flash', displayName: 'GLM-4.7 Flash', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
  ],
  minimax: [
    { name: 'MiniMax-2.5', displayName: 'MiniMax 2.5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
  ],
  moonshot: [
    { name: 'kimi k2.5', displayName: 'kimi k2.5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    ],
  qwen: [
    { name: 'qwen-3.5', displayName: '千问3.5', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'qwen-3.5-plus', displayName: '千问3.5Plus', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
    { name: 'qwen-3.5-max', displayName: '千问3.5Max', inputType: 'text', outputType: 'text', defaultTemperature: 0.7, defaultMaxTokens: 4096, supportsStreaming: 'yes' },
  ]
}
