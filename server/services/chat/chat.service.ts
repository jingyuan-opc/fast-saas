/**
 * 聊天服务
 * 使用 LangChain Agent 模式实现AI对话功能
 * 参考: https://docs.langchain.com/oss/javascript/langchain/short-term-memory
 */

import { RemoveMessage } from '@langchain/core/messages'
import { createAgent, createMiddleware } from 'langchain'
import { MemorySaver, REMOVE_ALL_MESSAGES } from '@langchain/langgraph'

import { db } from '~~/server/database/client'
import { aiProviders } from '~~/server/database/schema/biz.schema'
import { eq } from 'drizzle-orm'

import { ValidateError } from '~~/server/utils/error'
import { adminAiProviderService } from '../admin/ai-provider.service'
import { AiProviderType, DEFAULT_PROVIDER_MODELS } from '@@/shared/types/ai-provider'
import { createChatModelFromProvider } from './chat-model.factory'

// 聊天模型信息（包含供应商和模型信息）
export interface ChatModelInfo {
  providerId: number
  provider: AiProviderType
  modelName: string
  displayName: string
}

// 供应商信息（用于前端选择）
export interface ChatProviderInfo {
  providerId: number
  provider: AiProviderType
  displayName: string
  models: ChatModelInfo[]
}

/**
 * 消息修剪配置
 */
export interface TrimConfig {
  /** 最大 token 数量，默认 4096 */
  maxTokens: number
  /** 修剪策略: 'first' 保留最早消息, 'last' 保留最近消息 */
  strategy: 'first' | 'last'
}

/**
 * 默认修剪配置
 */
const DEFAULT_TRIM_CONFIG: TrimConfig = {
  maxTokens: 4096,
  strategy: 'last',
}

/**
 * Agent 实例缓存
 * key: `${provider}:${modelName}`
 */
const agentCache = new Map<string, Awaited<ReturnType<typeof createAgent>>>()

/**
 * 简单的 token 计数器
 */
function simpleTokenCounter(messages: any[]): number {
  let totalChars = 0
  for (const msg of messages) {
    if (typeof msg.content === 'string') {
      totalChars += msg.content.length
    } else if (Array.isArray(msg.content)) {
      for (const part of msg.content) {
        if (typeof part === 'string') {
          totalChars += part.length
        } else if (typeof part === 'object' && 'text' in part) {
          totalChars += (part as { text: string }).text.length
        }
      }
    }
  }
  return Math.ceil(totalChars / 3)
}

/**
 * 创建带消息修剪功能的 Agent
 */
async function createAgentWithTrim(
  providerType: AiProviderType,
  modelName: string,
  trimConfig: Partial<TrimConfig> = {}
): Promise<Awaited<ReturnType<typeof createAgent>>> {
  const cacheKey = `${providerType}:${modelName}:${trimConfig.maxTokens || DEFAULT_TRIM_CONFIG.maxTokens}`

  if (agentCache.has(cacheKey)) {
    return agentCache.get(cacheKey)!
  }

  const config = { ...DEFAULT_TRIM_CONFIG, ...trimConfig }

  // 创建消息修剪中间件（保留最新10条消息）
  const trimMessagesMiddleware = createMiddleware({
    name: 'TrimMessages',
    beforeModel: (state: any) => {
      const messages = state.messages
      const maxMessages = 10

      if (messages.length <= maxMessages) {
        return // 不需要修剪
      }

      // 保留第一条消息（系统消息）和最近的消息
      const firstMsg = messages[0]
      const recentMessages = messages.slice(-(maxMessages - 1))
      const newMessages = [firstMsg, ...recentMessages]

      return {
        messages: [new RemoveMessage({ id: REMOVE_ALL_MESSAGES }), ...newMessages],
      }
    },
  })

  // 创建 ChatModel
  const chatModel = await createChatModelFromProvider(providerType, modelName)

  // 创建 checkpointer
  const checkpointer = new MemorySaver()

  // 创建 Agent
  const agent = await createAgent({
    model: chatModel,
    tools: [],
    middleware: [trimMessagesMiddleware],
    checkpointer,
  })

  agentCache.set(cacheKey, agent)
  return agent
}

export class ChatService {
  /**
   * 获取可用的供应商列表（按供应商分组，用于级联选择）
   */
  async getAvailableProviders(): Promise<ChatProviderInfo[]> {
    const providers = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.status, 'active'))

    const result: ChatProviderInfo[] = []

    for (const provider of providers) {
      if (!provider.models || !Array.isArray(provider.models) || provider.models.length === 0) {
        continue
      }

      const models: ChatModelInfo[] = []
      const defaultModels = DEFAULT_PROVIDER_MODELS[provider.provider as AiProviderType]

      for (const modelName of provider.models) {
        const modelInfo = defaultModels?.find(m => m.name === modelName)

        // 只返回 text 输入和 text 输出的模型
        if (modelInfo?.inputType === 'text' && modelInfo?.outputType === 'text') {
          models.push({
            providerId: provider.id,
            provider: provider.provider as AiProviderType,
            modelName: modelName,
            displayName: modelInfo?.displayName || modelName,
          })
        }
      }

      // 只添加有可用模型的供应商
      if (models.length > 0) {
        result.push({
          providerId: provider.id,
          provider: provider.provider as AiProviderType,
          displayName: provider.displayName || provider.provider,
          models,
        })
      }
    }

    return result
  }

  

  /**
   * 流式发送消息
   * 使用用户 ID 作为会话线程 ID
   */
  async *sendMessageStream(
    userId: number,
    providerId: number,
    modelName: string,
    content: string,
    config?: {
      trim?: Partial<TrimConfig>
      systemPrompt?: string
    }
  ): AsyncGenerator<string> {
    // 获取供应商配置并验证
    const provider = await adminAiProviderService.getProviderConfigById(providerId)
    if (!provider) {
      throw new ValidateError('供应商不存在或已禁用')
    }

    if (!provider.apiKey) {
      throw new ValidateError('该供应商未配置API密钥')
    }

    if (!provider.models?.includes(modelName)) {
      throw new ValidateError('该模型不在可用列表中')
    }

    // 创建 Agent（带消息修剪）
    const agent = await createAgentWithTrim(provider.provider, modelName, config?.trim)

    // 使用用户 ID 作为线程 ID（一个用户只维护一个会话）
    const threadId = String(userId)

    // 调用 Agent
    const result = await agent.invoke(
      {
        messages: [{ role: 'user', content }],
        ...(config?.systemPrompt ? { systemPrompt: config.systemPrompt } : {}),
      },
      {
        configurable: { thread_id: threadId },
      }
    )

    // 提取最后一条 AI 消息
    const lastMessage = result.messages[result.messages.length - 1]
    if (lastMessage && typeof lastMessage.content === 'string') {
      yield lastMessage.content
    }
  }

  /**
   * 发送消息（非流式）
   */
  async sendMessage(
    userId: number,
    providerId: number,
    modelName: string,
    content: string,
    config?: {
      trim?: Partial<TrimConfig>
      systemPrompt?: string
    }
  ): Promise<string> {
    let fullResponse = ''
    for await (const chunk of this.sendMessageStream(userId, providerId, modelName, content, config)) {
      fullResponse += chunk
    }
    return fullResponse
  }

  /**
   * 清除用户会话
   */
  clearSession(_userId: number): void {
    // Agent 的 checkpointer 会自动管理会话
    // 这里可以清除缓存
    agentCache.clear()
  }

  /**
   * 获取活跃会话数量
   */
  getActiveSessionsCount(): number {
    return agentCache.size
  }
}

export const chatService = new ChatService()
