/**
 * 初始化 AI 供应商数据脚本
 * 使用方式: node --import tsx server/scripts/init-ai-providers.ts
 * 或者: npx tsx server/scripts/init-ai-providers.ts
 */

import { db } from '../database/client'
import { aiProviders } from '../database/schema/biz.schema'
import { eq } from 'drizzle-orm'
import {
  AI_PROVIDER_OPTIONS,
  DEFAULT_PROVIDER_MODELS,
  type AiProviderType
} from '../../shared/types/ai-provider'

async function initProviders() {
  console.log('开始初始化供应商数据...')

  for (const providerOption of AI_PROVIDER_OPTIONS) {
    // 检查是否已存在
    const existing = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.provider, providerOption.value))
      .limit(1)

    if (existing.length === 0) {
      const defaultModels = DEFAULT_PROVIDER_MODELS[providerOption.value]
      const modelNames = defaultModels ? defaultModels.map(m => m.name) : []

      await db.insert(aiProviders).values({
        provider: providerOption.value,
        displayName: providerOption.label,
        baseUrl: providerOption.defaultBaseUrl,
        apiKey: null,
        models: modelNames,
        status: 'active',
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      console.log(`初始化供应商: ${providerOption.label}, 模型: ${modelNames.join(', ')}`)
    } else {
      console.log(`  供应商已存在，跳过: ${providerOption.label}`)
    }
  }

  console.log('初始化完成!')
}

initProviders().catch((error) => {
  console.error('初始化失败:', error)
  process.exit(1)
})
