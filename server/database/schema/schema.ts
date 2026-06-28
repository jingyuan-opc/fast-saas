/**
 * fast-saas数据库基础表模式定义
 * 后续业务表的定义建议放到biz.schme.ts
 * 使用 Drizzle ORM 与 MySQL 进行类型安全的数据库操作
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
} from 'drizzle-orm/mysql-core'
import { relations } from 'drizzle-orm'

// ==================== 核心用户系统 ====================

// 用户表 - 存储用户基本信息
export const users = mysqlTable('users', {
  id: int('id').primaryKey().autoincrement(), // 用户ID，主键自增
  email: varchar('email', { length: 255 }).notNull(), // 邮箱地址，唯一标识
  password: varchar('password', { length: 255 }), // 密码哈希值（OAuth用户可为空）
  nickname: varchar('nickname', { length: 100 }), // 用户昵称
  avatar: varchar('avatar', { length: 500 }), // 头像URL地址
  emailVerified: mysqlEnum('email_verified', ['active', 'inactive']).notNull().default('inactive'), // 邮箱验证状态：已激活/未激活
  source: varchar('source', { length: 30 }).notNull().default('direct'), // 用户来源：直接注册/Google登录/GitHub登录
  platform: varchar('platform', { length: 50 }), // 平台标识
  lastLoginAt: datetime('last_login_at'), // 最后登录时间
  loginCount: int('login_count').notNull().default(0), // 登录次数统计
  status: mysqlEnum('status', ['active', 'inactive', 'suspended']).notNull().default('active'), // 用户状态：活跃/非活跃/已暂停
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
}, (table) => ({
  emailIdx: uniqueIndex('users_email_idx').on(table.email), // 邮箱唯一索引
  createdAtIdx: index('users_created_at_idx').on(table.createdAt), // 创建时间索引
}))

// OAuth绑定表 - 存储第三方OAuth账户绑定信息
export const oauthBind = mysqlTable('oauth_bind', {
  id: int('id').primaryKey().autoincrement(), // 绑定记录ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  provider: varchar('provider', { length: 50 }).notNull(), // OAuth提供商名称（google/github等）
  providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(), // OAuth提供商账户ID
  createdAt: datetime('created_at'), // 绑定时间
  updatedAt: datetime('updated_at'), // 更新时间
}, (table) => ({
  providerAccountIdx: uniqueIndex('oauth_bind_provider_account_idx').on(table.providerAccountId, table.provider), // 提供商+账户ID联合唯一索引
  userIdIdx: index('oauth_bind_user_id_idx').on(table.userId), // 用户ID索引
}))


// ==================== 定价与订阅系统 ====================

// 定价方案表 - 存储订阅计划信息
export const pricingPlans = mysqlTable('pricing_plans', {
  id: int('id').primaryKey().autoincrement(), // 方案ID，主键自增
  name: varchar('name', { length: 50 }).notNull(), // 方案名称（如：免费版、专业版、企业版）
  description: varchar('description', { length: 500 }), // 方案描述
  price: varchar('price', { length: 20 }).notNull().default('0'), // 价格（字符串格式支持小数）
  currency: varchar('currency', { length: 10 }).notNull().default('USD'), // 货币类型
  interval: varchar('interval', { length: 20 }).notNull().default('monthly'), // 计费周期（monthly/yearly）
  features: json('features'), // 功能特性列表（JSON格式）
  creditsIncluded: int('credits_included').notNull().default(0), // 包含的积分数量
  isActive: mysqlEnum('is_active', ['active', 'inactive']).notNull().default('active'), // 方案状态：可用/不可用
  sortOrder: int('sort_order').notNull().default(0), // 排序字段（数值越小越靠前）
  enableProviders: json('enable_providers').$type<Array<{ code: string; productId: string }>>(), // 支持的支付供应商列表（JSON格式，包含code和productId）
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
})

// 用户订阅表 - 存储用户订阅记录
export const subscriptions = mysqlTable('subscriptions', {
  id: int('id').primaryKey().autoincrement(), // 订阅记录ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  planId: int('plan_id').notNull(), // 关联的定价方案ID
  status: mysqlEnum('status', ['active', 'canceled', 'expired', 'unpaid']).notNull().default('active'), // 订阅状态：活跃/已取消/逾期/未支付
  currentPeriodStart: datetime('current_period_start').notNull(), // 当前计费周期开始时间
  currentPeriodEnd: datetime('current_period_end').notNull(), // 当前计费周期结束时间
  cancelAtPeriodEnd: mysqlEnum('cancel_at_period_end', ['yes', 'no']).notNull().default('no'), // 是否在周期结束时取消
  canceledAt: datetime('canceled_at'), // 取消时间
  provider: varchar('provider', { length: 20 }).notNull().default('creem'), // 支付提供商:'creem', 'stripe','alipay'
  subscriptionId: varchar('subscription_id', { length: 255 }), // 统一的订阅ID
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
}, (table) => ({
  userIdIdx: index('subscriptions_user_id_idx').on(table.userId), // 用户ID索引
  subscriptionIdIdx: index('subscriptions_subscription_id_idx').on(table.subscriptionId,table.provider) // 订阅ID索引
}))

// ==================== 积分系统 ====================

// 积分账户表 - 存储用户积分余额信息
export const creditAccounts = mysqlTable('credit_accounts', {
  id: int('id').primaryKey().autoincrement(), // 账户ID，主键自增
  userId: int('user_id').notNull().unique(), // 关联的用户ID（唯一）
  totalBalance: int('total_balance').notNull().default(0), // 总积分余额
  purchasedBalance: int('purchased_balance').notNull().default(0), // 购买的积分余额（永久有效）
  subscriptionBalance: int('subscription_balance').notNull().default(0), // 订阅赠送的积分余额（有有效期）
  totalEarned: int('total_earned').notNull().default(0), // 累计获得积分总数
  totalSpent: int('total_spent').notNull().default(0), // 累计消费积分总数
  lastEarnedAt: datetime('last_earned_at'), // 最后获得积分时间
  lastSpentAt: datetime('last_spent_at'), // 最后消费积分时间
  version: int('version').notNull().default(1), // 乐观锁版本号
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
}, (table) => ({
  userIdIdx: index('credit_accounts_user_id_idx').on(table.userId), // 用户ID索引
}))

// 积分交易记录表 - 记录所有积分变动流水
export const creditTransactions = mysqlTable('credit_transactions', {
  id: int('id').primaryKey().autoincrement(), // 交易记录ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  accountId: int('account_id').notNull(), // 关联的积分账户ID
  type: varchar('type', { length: 50 }).notNull(), // 交易类型（in/out/expired等）
  source: varchar('source', { length: 50 }).notNull(), // 积分来源（subscription/purchase/expiration等）
  amount: int('amount').notNull(), // 积分数量（正数为获得，负数为消费）
  balanceAfter: int('balance_after').notNull(), // 交易后总余额
  subscriptionBalanceAfter: int('subscription_balance_after').notNull(), // 交易后订阅积分余额
  purchasedBalanceAfter: int('purchased_balance_after').notNull(), // 交易后购买积分余额
  description: varchar('description', { length: 500 }), // 交易描述
  referenceId: varchar('reference_id', { length: 255 }), // 关联业务ID
  referenceType: varchar('reference_type', { length: 100 }), // 关联业务类型
  expiresAt: datetime('expires_at'), // 积分过期时间（仅针对订阅积分）
  createdAt: datetime('created_at'), // 创建时间
}, (table) => ({
  userIdIdx: index('credit_transactions_user_id_idx').on(table.userId), // 用户ID索引
}))

// 订阅积分使用统计表 - 按月统计订阅积分使用情况
export const subscriptionUsage = mysqlTable('subscription_usage', {
  id: int('id').primaryKey().autoincrement(), // 统计记录ID，主键自增
  subscriptionId: int('subscription_id').notNull(), // 关联的订阅ID
  userId: int('user_id').notNull(), // 关联的用户ID
  operation: varchar('operation', { length: 100 }).notNull(), // 操作类型（如：generate_image, translate_text等）
  period: datetime('period').notNull(), // 统计周期（每月1号00:00:00）
  creditsConsumed: int('credits_consumed').notNull(), // 消费的订阅积分数量
  createdAt: datetime('created_at'), // 创建时间
}, (table) => ({
  subscriptionIdIdx: index('subscription_usage_subscription_id_idx').on(table.userId,table.subscriptionId), // 订阅ID索引

}))

// 购买积分使用统计表 - 记录购买积分的使用情况
export const creditPurchasedUsage = mysqlTable('credit_purchased_usage', {
  id: int('id').primaryKey().autoincrement(), // 使用记录ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  operation: varchar('operation', { length: 100 }).notNull(), // 操作类型（如：generate_image, translate_text等）
  creditsConsumed: int('credits_consumed').notNull(), // 消费的购买积分数量
  createdAt: datetime('created_at'), // 创建时间
}, (table) => ({
  userIdIdx: index('credit_purchased_usage_user_id_idx').on(table.userId) // 用户ID索引
}))

// ==================== 支付系统 ====================

// 支付记录表 - 存储所有支付交易记录
export const payments = mysqlTable('payments', {
  id: int('id').primaryKey().autoincrement(), // 支付记录ID，主键自增
  orderNo: varchar('order_no', { length: 60 }).notNull().unique(), // 订单号（唯一）
  userId: int('user_id').notNull(), // 关联的用户ID
  productId: int('product_id').notNull(), // 关联的产品ID（定价方案或积分包）
  productType: mysqlEnum('product_type', ['subscription', 'credit_package']).notNull(), // 产品类型（订阅/积分包）
  amount: varchar('amount', { length: 20 }).notNull(), // 支付金额（字符串格式支持小数）
  currency: varchar('currency', { length: 10 }).notNull().default('USD'), // 货币类型
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 支付状态：待支付/成功/失败/已取消/已退款
  provider: varchar('provider', { length: 20 }).notNull().default('creem'), // 支付提供商:'creem', 'stripe','alipay'
  providerId: varchar('provider_id', { length: 255 }), // 支付提供商的交易ID
  metadata: json('metadata'), // 支付元数据（JSON格式）
  note: varchar('note', { length: 500 }), // 支付备注
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
}, (table) => ({
  orderNoIdx: uniqueIndex('payments_order_no_idx').on(table.orderNo), // 订单号唯一索引
  userIdIdx: index('payments_user_id_idx').on(table.userId), // 用户ID索引
  providerIdIdx: uniqueIndex('payments_provider_id_idx').on(table.providerId, table.provider), // 支付提供商ID索引

}))

// 积分包表 - 存储预付费积分包信息
export const creditPackages = mysqlTable('credit_packages', {
  id: int('id').primaryKey().autoincrement(), // 积分包ID，主键自增
  name: varchar('name', { length: 100 }).notNull(), // 积分包名称（如：基础包、专业包、企业包）
  credits: int('credits').notNull(), // 包含的积分数量
  price: varchar('price', { length: 20 }).notNull(), // 价格（字符串格式支持小数）
  currency: varchar('currency', { length: 10 }).notNull().default('USD'), // 货币类型
  isActive: mysqlEnum('is_active', ['active', 'inactive']).notNull().default('active'), // 包状态：可用/不可用
  sortOrder: int('sort_order').notNull().default(0), // 排序字段（数值越小越靠前）
  enableProviders: json('enable_providers').$type<Array<{ code: string; productId: string }>>(), // 支持的支付供应商列表（JSON格式，包含code和productId）
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
})


// ==================== Webhook事件系统 ====================

// Webhook事件表 - 用于跟踪Webhook事件处理和确保幂等性
export const webhookEvents = mysqlTable('webhook_events', {
  id: int('id').primaryKey().autoincrement(), // 事件记录ID，主键自增
  eventId: varchar('event_id', { length: 255 }).notNull().unique(), // 支付平台的事件ID（唯一）
  eventType: varchar('event_type', { length: 100 }).notNull(), // 事件类型（payment.succeeded/subscription.canceled等）
  processed: mysqlEnum('processed', ['yes', 'no']).notNull().default('no'), // 处理状态：已处理/未处理
  processedAt: datetime('processed_at'), // 处理时间
  data: json('data').notNull(), // 完整的Webhook事件数据（JSON格式）
  provider: varchar('provider', { length: 20 }).notNull().default('creem'), // 支付提供商:'creem', 'stripe','alipay'

}, (table) => ({
  eventIdIdx: uniqueIndex('webhook_events_event_id_idx').on(table.eventId,table.provider), // 事件ID唯一索引
}))


// ==================== AI会话系统 ====================

// AI生成会话表 - 管理用户的AI生成会话
export const aiSessions = mysqlTable('ai_sessions', {
  id: int('id').primaryKey().autoincrement(), // 会话ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  title: varchar('title', { length: 255 }).notNull(), // 会话标题
  taskType: varchar('task_type', { length: 50 }).notNull(), // 任务类型:按业务分类，template_creation表示基于模板的图片创作

  // 会话业务元数据（JSON格式存储）
  // 如：初始参数、模板信息、生成配置等
  metadata: json('metadata'),

  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间

}, (table) => ({
  userStatusIdx: index('ai_sessions_user_status_idx').on(table.userId, table.taskType), // 用户+状态索引
  createdAtIdx: index('ai_sessions_created_at_idx').on(table.createdAt, table.taskType), // 创建时间索引
}))

// AI会话结果表 - 存储会话中的具体生成结果
export const aiSessionResults = mysqlTable('ai_session_results', {
  id: int('id').primaryKey().autoincrement(), // 结果ID，主键自增
  sessionId: int('session_id').notNull(), // 关联的会话ID
  taskId: int('task_id').notNull(), // 关联的任务ID（来自tasks表）
  //任务状态
  status: mysqlEnum('status', ['pending', 'processing', 'completed', 'failed', 'cancelled']).notNull().default('pending'), // 任务状态

  // 任务结果数据，冗余，可以删除完成的task数据
  resultData: json('result_data').notNull(), // 生成结果数据（JSON格式）
  resultType: varchar('result_type', { length: 50 }).notNull(), // 结果类型（image, video, text等）

  // 元数据
  metadata: json('metadata'), // 结果相关的元数据（模型参数、耗时等）

  createdAt: datetime('created_at'), // 创建时间
}, (table) => ({
  sessionIdIdx: index('ai_session_results_session_id_idx').on(table.sessionId), // 会话ID索引
}))

// ==================== 任务系统 ====================

// 任务表 - 存储异步任务信息
export const tasks = mysqlTable('tasks', {
  id: int('id').primaryKey().autoincrement(), // 任务ID，主键自增
  userId: int('user_id').notNull(), // 关联的用户ID
  taskType: varchar('task_type', { length: 50 }).notNull(), // 任务类型
  status: mysqlEnum('status', ['pending', 'processing', 'completed', 'failed', 'cancelled']).notNull().default('pending'), // 任务状态

  // 输入输出
  inputData: json('input_data').notNull(), // 任务输入参数
  outputData: json('output_data'), // 大模型调用输出结果
  finallyResult: json('finally_result'), // 业务处理后的最终结果
  errorMessage: json('error_message'), // 错误信息（JSON格式，包含code、message、details）

  // 执行控制
  priority: int('priority').notNull().default(5), // 任务优先级（1-10，数字越大优先级越高）
  retryCount: int('retry_count').notNull().default(0), // 已重试次数
  maxRetries: int('max_retries').notNull().default(3), // 最大重试次数
  timeoutSeconds: int('timeout_seconds').notNull().default(300), // 超时时间（秒）

  // 积分退还状态
  creditsRefunded: mysqlEnum('credits_refunded', ['yes', 'no']).notNull().default('no'), // 积分是否已退还

  // 时间戳
  createdAt: datetime('created_at'), // 创建时间
  updatedAt: datetime('updated_at'), // 更新时间
  startedAt: datetime('started_at'), // 开始执行时间
  completedAt: datetime('completed_at') // 完成时间
}, (table) => ({
  userIdIdx: index('tasks_user_id_idx').on(table.userId, table.taskType), // 用户ID索引
}))

// ==================== 表关系定义 ====================

// 用户表关系定义
export const usersRelations = relations(users, ({ many, one }) => ({
  accounts: many(oauthBind), // 用户有多个OAuth绑定
  subscriptions: many(subscriptions), // 用户有多个订阅记录
  creditAccount: one(creditAccounts, { // 用户有一个积分账户
    fields: [users.id],
    references: [creditAccounts.userId],
  }),
  payments: many(payments), // 用户有多条支付记录
  tasks: many(tasks), // 用户有多个任务
}))

// OAuth绑定表关系定义
export const oauthBindRelations = relations(oauthBind, ({ one }) => ({
  user: one(users, { // OAuth绑定关联一个用户
    fields: [oauthBind.userId],
    references: [users.id],
  }),
}))

// 订阅表关系定义
export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { // 订阅关联一个用户
    fields: [subscriptions.userId],
    references: [users.id],
  }),
  plan: one(pricingPlans, { // 订阅关联一个定价方案
    fields: [subscriptions.planId],
    references: [pricingPlans.id],
  }),
}))

// 积分账户表关系定义
export const creditAccountsRelations = relations(creditAccounts, ({ one, many }) => ({
  user: one(users, { // 积分账户关联一个用户
    fields: [creditAccounts.userId],
    references: [users.id],
  }),
  transactions: many(creditTransactions), // 积分账户有多条交易记录
}))

// 积分交易表关系定义
export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  account: one(creditAccounts, { // 交易记录关联一个积分账户
    fields: [creditTransactions.accountId],
    references: [creditAccounts.id],
  }),
}))

// 定价方案表关系定义
export const pricingPlansRelations = relations(pricingPlans, ({ many }) => ({
  subscriptions: many(subscriptions), // 定价方案有多个订阅记录
}))

// 任务表关系定义
export const tasksRelations = relations(tasks, ({ one }) => ({
  user: one(users, { // 任务关联一个用户
    fields: [tasks.userId],
    references: [users.id],
  }),
}))

// AI会话表关系定义
export const aiSessionsRelations = relations(aiSessions, ({ one, many }) => ({
  user: one(users, { // 会话关联一个用户
    fields: [aiSessions.userId],
    references: [users.id],
  }),
  results: many(aiSessionResults), // 会话有多个结果
}))

// AI会话结果表关系定义
export const aiSessionResultsRelations = relations(aiSessionResults, ({ one }) => ({
  session: one(aiSessions, { // 结果关联一个会话
    fields: [aiSessionResults.sessionId],
    references: [aiSessions.id],
  }),
}))



// ==================== 类型定义 ====================

// 基础系统类型
export type User = typeof users.$inferSelect // 用户查询类型
export type NewUser = typeof users.$inferInsert // 用户创建类型
export type Account = typeof oauthBind.$inferSelect // OAuth绑定查询类型
export type NewAccount = typeof oauthBind.$inferInsert // OAuth绑定创建类型

// 定价、订阅和积分系统类型
export type PricingPlan = typeof pricingPlans.$inferSelect // 定价方案查询类型
export type NewPricingPlan = typeof pricingPlans.$inferInsert // 定价方案创建类型
export type Subscription = typeof subscriptions.$inferSelect // 订阅查询类型
export type NewSubscription = typeof subscriptions.$inferInsert // 订阅创建类型
export type CreditAccount = typeof creditAccounts.$inferSelect // 积分账户查询类型
export type NewCreditAccount = typeof creditAccounts.$inferInsert // 积分账户创建类型
export type CreditTransaction = typeof creditTransactions.$inferSelect // 积分交易查询类型
export type NewCreditTransaction = typeof creditTransactions.$inferInsert // 积分交易创建类型
export type SubscriptionUsage = typeof subscriptionUsage.$inferSelect // 订阅使用量查询类型
export type NewSubscriptionUsage = typeof subscriptionUsage.$inferInsert // 订阅使用量创建类型
export type CreditPurchasedUsage = typeof creditPurchasedUsage.$inferSelect // 购买积分使用量查询类型
export type NewCreditPurchasedUsage = typeof creditPurchasedUsage.$inferInsert // 购买积分使用量创建类型
export type Payment = typeof payments.$inferSelect // 支付记录查询类型
export type NewPayment = typeof payments.$inferInsert // 支付记录创建类型
export type CreditPackage = typeof creditPackages.$inferSelect // 积分包查询类型
export type NewCreditPackage = typeof creditPackages.$inferInsert // 积分包创建类型
export type WebhookEvent = typeof webhookEvents.$inferSelect // Webhook事件查询类型
export type NewWebhookEvent = typeof webhookEvents.$inferInsert // Webhook事件创建类型

// 任务系统类型
export type Task = typeof tasks.$inferSelect // 任务查询类型
export type NewTask = typeof tasks.$inferInsert // 任务创建类型

// AI会话系统类型
export type AiSession = typeof aiSessions.$inferSelect // AI会话查询类型
export type NewAiSession = typeof aiSessions.$inferInsert // AI会话创建类型
export type AiSessionResult = typeof aiSessionResults.$inferSelect // AI会话结果查询类型
export type NewAiSessionResult = typeof aiSessionResults.$inferInsert // AI会话结果创建类型



