/**
 * Subscription Service
 * Handles subscription management with Creem payment integration
 * Clean architecture with proper separation of concerns
 */

import { db } from '~~/server/database/client'
import { getPaymentProvider } from '@@/server/support/payment'
import { pricingPlans, subscriptions, subscriptionUsage, payments, PricingPlan } from '~~/server/database/schema/schema'
import { eq, desc, sum, gte, lt, and } from 'drizzle-orm'

import { createFrom } from '~~/server/utils/object'
import { generateOrderNoWithPrefix } from '~~/server/utils/order'
import type { Subscription } from '~~/server/database/schema/schema'
import { PricingPlan as SharedPricingPlan, CheckoutResponse, CurrentSubscriptionResponse } from '@@/shared/types/billing'
import { logger } from '@@/server/utils/logger'



/**
 * Subscription service class
 * Implements subscription business logic with unified payment provider
 */
export class SubscriptionService {


  /**
   * 创建订阅结账会话
   * @param userId 用户ID
   * @param planId 计划ID
   * @param provider 支付商 (必选)
   * @param plat 平台标识 'h5' | 'pc' | 'mobile' (可选)
   * @returns 包含结账URL的响应
   */
  async createSubscriptionCheckout(
    userId: number,
    planId: number,
    provider: string,
    plat?: string
  ): Promise<CheckoutResponse> {
    //logger.info(`Creating subscription checkout for user ${userId}, plan ${planId}`)

    // 1. 查询计划信息
    const plan = await db.query.pricingPlans.findFirst({
      where: eq(pricingPlans.id, planId)
    })

    if (!plan) {
      logger.error(`Plan not found: ${planId}`)
      throw new Error(`Pricing plan not found: ${planId}`)
    }

    if (!plan.isActive || plan.isActive === 'inactive') {
      logger.error(`Plan is not active: ${planId}`)
      throw new Error(`Pricing plan is not available: ${planId}`)
    }

    // 2. 验证 provider 是否在 enableProviders 中
    const enableProviders = (plan.enableProviders || []) as Array<{ code: string; productId: string }>
    const enabledProvider = enableProviders.find(p => p.code === provider)

    if (!enabledProvider) {
      logger.error(`Provider ${provider} is not enabled for plan ${planId}`)
      throw new Error(`Payment provider ${provider} is not available for this plan`)
    }

    if (!enabledProvider.productId) {
      logger.error(`Provider ${provider} does not have product ID for plan ${planId}`)
      throw new Error(`Pricing plan configuration error: missing product ID for provider ${provider}`)
    }

    // 获取用户当前订阅
    const subscription = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId)
    })

    if (subscription && subscription.currentPeriodEnd && subscription.currentPeriodEnd > new Date()) {
      logger.error(`User ${userId} already has an active subscription: ${subscription.id}`)
      throw new Error(`You already have an active subscription`)
    }

    // Generate unique order number
    const orderNo = generateOrderNoWithPrefix(`${userId}_`)

    // 3. 调用Payment Provider API创建结账会话
    const checkoutSession = await getPaymentProvider(provider as any).createCheckoutSession({
      userId,
      productId: enabledProvider.productId,
      productType: 'subscription',
      amount: plan.price,
      metadata: {
        planId: planId.toString()
      },
      successUrl: `${process.env.SITE_DOMAIN}/profile/subscription`,
      mode: 'subscription',
      plat: plat,
      orderNo: orderNo
    })

    let providerId=checkoutSession.id
    let metadata={}
    //首次购买订阅，调用checkout获得支付地址，后端记录payments,providerId=checkoutSession.id
    if(provider=='stripe'){
      //stripe由于订阅激活事件中不能获取到自定义订单号，需要特殊处理，使用invoice_id作为providerId，以解决创建重复订单记录问题
      providerId=checkoutSession.invoice?.toString() || ''
      metadata={
        sessionId: checkoutSession.id
      }
    }

    // Create payment record with pending status
    await db.insert(payments).values({
      orderNo,
      userId,
      productId: planId,
      productType: 'subscription',
      amount: plan.price,
      currency: plan.currency || 'USD',
      status: 'pending',
      provider,
      providerId: providerId,
      metadata: metadata,
      note:"purchase subscription",
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // 4. 返回结账URL
    return createFrom(CheckoutResponse, {
      checkoutUrl: String(checkoutSession.checkoutUrl || ''),
      sessionId: String(checkoutSession.id || ''),
      provider: checkoutSession.provider,
      plat: checkoutSession.plat
    })
  }

  /**
   * 获取用户当前订阅
   * @param userId 用户ID
   * @returns 用户当前订阅信息
   */
  async getCurrentSubscription(userId: number): Promise<Subscription | null> {
   // logger.info(`Getting current subscription for user ${userId}`)

    const subscription = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
      orderBy: desc(subscriptions.createdAt)
    })

    return subscription || null
  }

  /**
   * 获取用户当前订阅详情（包含使用统计）
   * @param userId 用户ID
   * @returns 用户当前订阅详情信息
   */
  async getCurrentSubscriptionWithUsage(userId: number): Promise<CurrentSubscriptionResponse | null> {
    //logger.info(`Getting current subscription with usage for user ${userId}`)

    // 获取当前订阅
    const subscription = await this.getCurrentSubscription(userId)
    if (!subscription) {
      return null
    }

    // 获取计划详情
    const plan = await this.getPricingPlanById(subscription.planId)
    if (!plan) {
      logger.error(`Plan not found for subscription ${subscription.id}: ${subscription.planId}`)
      throw new Error(`Pricing plan not found: ${subscription.planId}`)
    }

    // 计算当前订阅周期已使用的积分数量（基于period字段查询当前计费周期）
    const usageResult = await db
      .select({
        totalCredits: sum(subscriptionUsage.creditsConsumed).mapWith(Number)
      })
      .from(subscriptionUsage)
      .where(
        and(
          eq(subscriptionUsage.subscriptionId, subscription.id),
          gte(subscriptionUsage.period, subscription.currentPeriodStart!),
          lt(subscriptionUsage.period, subscription.currentPeriodEnd!)
        )
      )

    const creditsUsed = usageResult[0]?.totalCredits || 0

    // 创建响应数据
    const response = new CurrentSubscriptionResponse({
      id: subscription.id,
      userId: subscription.userId,
      planId: subscription.planId,
      status: subscription.status,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      creditsUsed,
      usagePercentage: plan.creditsIncluded && plan.creditsIncluded > 0 ? Math.round((creditsUsed / (plan.creditsIncluded || 0)) * 100) : 0,
      plan: {
        id: plan.id || 0,
        name: plan.name || '',
        description: plan.description || '',
        price: plan.price || '',
        currency: plan.currency || 'USD',
        interval: plan.interval || '',
        features: plan.features || [],
        creditsIncluded: plan.creditsIncluded || 0
      }
    })

    // 添加可选字段
    if (subscription.currentPeriodEnd) {
      response.nextBillingDate = subscription.currentPeriodEnd
    }
    if (subscription.canceledAt) {
      response.canceledAt = subscription.canceledAt
    }

    return response
  }

  /**
   * 取消订阅
   * @param userId 用户ID
   * @param cancelAtPeriodEnd 是否在当前周期结束时取消
   * @returns 操作结果
   */
  async cancelSubscription(userId: number, cancelAtPeriodEnd: boolean = true): Promise<void> {
    //logger.info(`Cancelling subscription for user ${userId}`)

    // 获取用户当前订阅
    const subscription = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId)
    })

    if (!subscription) {
      logger.error(`No subscription found for user ${userId}`)
      throw new Error(`No active subscription found for user: ${userId}`)
    }

    if (!subscription.subscriptionId) {
      logger.error(`Subscription does not have subscription ID: ${subscription.id}`)
      throw new Error(`Subscription configuration error: missing subscription ID`)
    }

    // 调用Payment Provider API取消订阅
    await getPaymentProvider(subscription.provider).cancelSubscription(subscription.subscriptionId, cancelAtPeriodEnd)

    // 更新本地订阅状态
    await db.update(subscriptions)
      .set({
        status: 'canceled',
        cancelAtPeriodEnd: cancelAtPeriodEnd ? 'yes' : 'no',
        updatedAt: new Date()
      })
      .where(eq(subscriptions.id, subscription.id))

    //logger.info(`Cancelled subscription for user ${userId}`)
  }

  /**
   * 创建订阅记录
   * @param userId 用户ID
   * @param planId 计划ID
   * @param subscriptionId 订阅ID
   * @param provider 支付提供商
   * @returns 操作结果
   */
  async createSubscription(
    userId: number,
    planId: number,
    subscriptionId: string,
    provider: 'creem'|'stripe'|'alipay'|'wechatpay',
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    tx: any
  ): Promise<any> {

    // Get or create subscription using transaction
    let existingSubscription = await tx
      .select()
      .from(subscriptions)
      .where(and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.provider, provider)
      ))
      .limit(1)

    if (existingSubscription.length === 0) {
      const newSubscription={
        userId,
        planId: planId,
        status: 'active',
        currentPeriodStart,
        currentPeriodEnd,
        subscriptionId: subscriptionId,
        provider: provider,
        cancelAtPeriodEnd: 'no',
        createdAt: new Date(),
        updatedAt: new Date()
      }
      // Create new subscription
      await tx.insert(subscriptions).values(newSubscription)
      existingSubscription=newSubscription
    } else {
      // Update existing subscription
      if (!existingSubscription[0]) {
        logger.error(`Existing subscription not found`)
        return null
      }

      await tx
        .update(subscriptions)
        .set({
          planId: planId,
          status: 'active',
          currentPeriodStart,
          currentPeriodEnd,
          subscriptionId: subscriptionId,
          updatedAt: new Date()
        })
        .where(eq(subscriptions.id, existingSubscription[0].id))
    }
    return existingSubscription

    //logger.info(`update subscription for user ${userId}, plan ${planId}`)
  }

  async continueSubscription(
    subscriptionId: number,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    tx: any
  ): Promise<void> {

    await tx
      .update(subscriptions)
      .set({
        status: 'active',
        currentPeriodStart,
        currentPeriodEnd,
        updatedAt: new Date()
      })
      .where(eq(subscriptions.id, subscriptionId))
  }



  /**
   * 获取定价计划
   * @param planId 计划ID
   * @returns 定价计划信息
   */
  async getPricingPlanById(planId: number): Promise<PricingPlan | null> {
    const results = await db
      .select()
      .from(pricingPlans)
      .where(eq(pricingPlans.id, planId))
      .limit(1)

    if (!results[0]) {
      return null
    }

    return results[0]
  }



  /**
   * 获取所有活跃的订阅计划
   * @returns 所有活跃的订阅计划列表
   */
  async getActivePricingPlans(): Promise<SharedPricingPlan[]> {

    // 获取所有活跃的订阅计划，按排序字段排序
    const plans: PricingPlan[] = await db
      .select()
      .from(pricingPlans)
      .where(eq(pricingPlans.isActive, 'active'))
      .orderBy(pricingPlans.sortOrder)

    // 使用createFrom进行数据转换，避免逐字段复制
    // 确保返回的数据完全符合 SharedPricingPlan 类型定义
    return plans.map(plan => {
      return createFrom(SharedPricingPlan, plan)
    })
  }
}

// Create singleton instance
export const subscriptionService = new SubscriptionService()

export default subscriptionService