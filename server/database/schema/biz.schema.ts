/**
 * 业务模块的表模式定义
 */
import {
  mysqlTable,
  varchar,
  int,
  datetime,
  mysqlEnum,
  uniqueIndex,
  index,
  json,
  decimal,
} from 'drizzle-orm/mysql-core'

// ==================== AI供应商配置 ====================

// AI供应商配置表 - 管理各AI服务供应商的API配置
export const aiProviders = mysqlTable('ai_providers', {
  id: int('id').primaryKey().autoincrement(),

  // 供应商标识（唯一）
  provider: varchar('provider', { length: 50 }).notNull(), // openai/anthropic/google/openrouter/deepseek/zhipuai/minimax/moonshot/qwen
  displayName: varchar('display_name', { length: 200 }).notNull(), // 显示名称：OpenAI、智谱AI

  // API配置
  baseUrl: varchar('base_url', { length: 200 }), // API基础URL（可选，留空使用默认）
  apiKey: varchar('api_key', { length: 200 }), // API密钥（加密存储）

  // 可用模型列表（模型名称数组）
  models: json('models').notNull().$type<string[]>(),

  // 状态
  status: mysqlEnum('status', ['active', 'inactive']).notNull().default('active'),
  sortOrder: int('sort_order').notNull().default(0),

  createdAt: datetime('created_at'),
  updatedAt: datetime('updated_at'),
}, (table) => ({
  providerIdx: uniqueIndex('ai_providers_provider_idx').on(table.provider),
  statusSortIdx: index('ai_providers_status_sort_idx').on(table.status, table.sortOrder),
}))

// ==================== 类型定义 ====================

export type AiProvider = typeof aiProviders.$inferSelect
export type NewAiProvider = typeof aiProviders.$inferInsert
