/**
 * 管理员AI供应商配置服务
 * 提供供AI应商配置的增删改查、状态管理功能
 */

import { db } from '~~/server/database/client'
import { aiProviders } from '~~/server/database/schema/biz.schema'
import { eq, and, sql } from 'drizzle-orm'
import {
  AiProviderInfo,
  AiProviderType,
  DEFAULT_PROVIDER_MODELS,
  AI_PROVIDER_OPTIONS,
} from '@@/shared/types/ai-provider'
import { ValidateError } from '~~/server/utils/error'
import { logger } from '~~/server/utils/logger'

/**
 * 管理员AI供应商配置服务类
 */
export class AdminAiProviderService {
  /**
   * 获取供应商配置列表（不返回apiKey）
   */
  async getProviders(params: { status?: 'active' | 'inactive'; keyword?: string } = {}): Promise<Omit<AiProviderInfo, 'apiKey'>[]> {
    // 构建查询条件
    const conditions = []

    // 添加状态筛选
    if (params.status) {
      conditions.push(eq(aiProviders.status, params.status))
    }

    // 添加关键词筛选
    if (params.keyword) {
      conditions.push(
        sql`(${aiProviders.displayName} LIKE ${`%${params.keyword}%`} OR ${aiProviders.provider} LIKE ${`%${params.keyword}%`})`
      )
    }

    // 执行查询
    const result = await db
      .select({
        id: aiProviders.id,
        provider: aiProviders.provider,
        displayName: aiProviders.displayName,
        baseUrl: aiProviders.baseUrl,
        models: aiProviders.models,
        status: aiProviders.status,
        sortOrder: aiProviders.sortOrder,
        createdAt: aiProviders.createdAt,
        updatedAt: aiProviders.updatedAt,
      })
      .from(aiProviders)
      .where(and(...conditions))
      .orderBy(aiProviders.sortOrder)

    return result as Omit<AiProviderInfo, 'apiKey'>[]
  }

  /**
   * 根据ID获取供应商配置（包含apiKey，用于编辑）
   */
  async getProviderById(id: number): Promise<AiProviderInfo | null> {
    const result = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.id, id))
      .limit(1)

    if (result.length === 0) {
      return null
    }

    return result[0] as AiProviderInfo
  }

  /**
   * 创建供应商配置
   */
  async createProvider(data: { provider: AiProviderType; displayName: string; baseUrl?: string; apiKey?: string; models?: string[]; sortOrder?: number }): Promise<void> {
    // 检查 provider 是否已存在
    const existing = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.provider, data.provider))
      .limit(1)

    if (existing.length > 0) {
      throw new ValidateError('该供应商已存在')
    }

    // 使用环境变量作为 fallback
    const effectiveApiKey = data.apiKey 
    const effectiveBaseUrl = data.baseUrl 

    if(!effectiveApiKey) {
      throw new ValidateError(`${providerType} API Key 不能为空`)
    }


    await db.transaction(async (tx) => {
      await tx.insert(aiProviders).values({
        provider: data.provider,
        displayName: data.displayName,
        baseUrl: effectiveBaseUrl,
        apiKey: effectiveApiKey,
        models: data.models || DEFAULT_PROVIDER_MODELS[data.provider]?.map(m => m.name) || [],
        status: 'active',
        sortOrder: data.sortOrder || 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    })
  }

  /**
   * 更新供应商配置
   */
  async updateProvider(id: number, data: { displayName?: string; baseUrl?: string; apiKey?: string; models?: string[]; sortOrder?: number; status?: 'active' | 'inactive' }): Promise<void> {
    // 检查供应商是否存在
    const existing = await this.getProviderById(id)
    if (!existing) {
      throw new ValidateError('供应商配置不存在')
    }

    await db.transaction(async (tx) => {
      await tx
        .update(aiProviders)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(aiProviders.id, id))
    })
  }

  /**
   * 切换供应商状态
   */
  async toggleProviderStatus(id: number, status: 'active' | 'inactive'): Promise<void> {
    await this.updateProvider(id, { status })
  }

  /**
   * 删除供应商配置
   */
  async deleteProvider(id: number): Promise<void> {
    // 检查供应商是否存在
    const existing = await this.getProviderById(id)
    if (!existing) {
      throw new ValidateError('供应商配置不存在')
    }

    await db.transaction(async (tx) => {
      await tx.delete(aiProviders).where(eq(aiProviders.id, id))
    })
  }

  /**
   * 根据ID获取供应商配置（包含敏感信息，用于实际调用）
   */
  async getProviderConfigById(id: number): Promise<AiProviderInfo | null> {
    return this.getProviderById(id)
  }

  /**
   * 获取可用的聊天模型列表（用于前台选择）
   * 只返回 text 输入/text 输出的模型
   */
  async getAvailableChatModels(): Promise<Array<{ providerId: number; provider: AiProviderType; modelName: string; displayName: string }>> {
    const providers = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.status, 'active'))
      .orderBy(aiProviders.sortOrder)

    const models: Array<{ providerId: number; provider: AiProviderType; modelName: string; displayName: string }> = []

    for (const provider of providers) {
      if (provider.models && Array.isArray(provider.models)) {
        for (const modelName of provider.models) {
          // 获取模型显示名称
          const defaultModels = DEFAULT_PROVIDER_MODELS[provider.provider as AiProviderType]
          const modelInfo = defaultModels?.find(m => m.name === modelName)

          models.push({
            providerId: provider.id,
            provider: provider.provider as AiProviderType,
            modelName: modelName,
            displayName: modelInfo?.displayName || modelName,
          })
        }
      }
    }

    return models
  }

  /**
   * 根据 provider 标识获取供应商配置
   */
  async getProviderByType(providerType: AiProviderType): Promise<AiProviderInfo | null> {
    const result = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.provider, providerType))
      .limit(1)

    let provider= result[0] || null
    if (!provider) {
      throw new ValidateError('供应商配置不存在')
    }
    
    if (provider.status !== 'active') {
      throw new ValidateError('供应商已禁用')
    }
    return provider
    
  }

  /**
   * 初始化默认供应商数据
   */
  async initializeDefaultProviders(): Promise<void> {
    for (const providerOption of AI_PROVIDER_OPTIONS) {
      // 检查是否已存在
      const existing = await db
        .select()
        .from(aiProviders)
        .where(eq(aiProviders.provider, providerOption.value))
        .limit(1)

      if (existing.length === 0) {
        const defaultModels = DEFAULT_PROVIDER_MODELS[providerOption.value]
        await db.insert(aiProviders).values({
          provider: providerOption.value,
          displayName: providerOption.label,
          baseUrl: providerOption.defaultBaseUrl,
          apiKey: null,
          models: defaultModels?.map(m => m.name) || [],
          status: 'active',
          sortOrder: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        logger.info(`初始化供应商: ${providerOption.label}`)
      }
    }
  }
}

// 导出服务实例
export const adminAiProviderService = new AdminAiProviderService()
