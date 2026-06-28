/**
 * Payment Service
 * Handles Creem payment integration and payment processing
 * Clean architecture with proper separation of concerns
 */


import { pricingPlans, subscriptions } from '~~/server/database/schema/schema'
import { eq, and } from 'drizzle-orm'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import { creditService } from '~~/server/services/billing/credit.service'
import { billingHistoryService } from '@@/server/services/billing/billing-history.service'
import { CheckoutComleteEventService } from '~~/server/services/webhooks/checkout.complete.service'

import { logger } from '@@/server/utils/logger'

import type {
  NormalizedWebhookPayload,
  WebhookEvent
} from '~~/server/support/payment/types'

/**
 * 订阅创建后，后续生命周期实际处理
 */
export class SubscriptionLifecycleEventService {

  eventOrPayload: NormalizedWebhookPayload

  tx: any

  constructor(data: NormalizedWebhookPayload, tx: any) {
    this.eventOrPayload = data
    this.tx = tx
  }



  /**
   * 订阅续费事件
   */
  async handleSubscriptionPaidWithTx() {

    const { provider, orderId, thirdBillNo, amount, currency, status, subscriptionId, currentPeriodStart, currentPeriodEnd, metadata } = this.eventOrPayload
    let existingSubscription = await this.tx.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.subscriptionId, subscriptionId!),
        eq(subscriptions.provider, provider)
      )
    })
    let userId = 0
    if (existingSubscription) {
      userId = existingSubscription.userId
    } else {
      //购买开始后的第二个扣款周期，不会出现这种情况。只有第一次购买订阅时，可能由于事件顺序错乱可能导致，这种情况可以忽略，因为第一次购买时，
      // 在checkout事件中处理了
      //首次购买订阅计划时创建订阅数据
      logger.info('subscription.paid event for reset subscription, ignore it,maybe it is the first time to buy subscription')
      return
    }


    // 查询计划信息
    // Get the plan to find the productId (provider's product ID)
    const plan = await this.tx.query.pricingPlans.findFirst({
      where: eq(pricingPlans.id, existingSubscription.planId)
    })


    if (!plan) {
      throw new Error(`Pricing plan not found: ${existingSubscription.planId}`)
    }

    //增加支付记录
    const isSuccess = await billingHistoryService.addPaymentsRecord(this.tx, {
      thirdBillNo: thirdBillNo || '',
      orderId: orderId || '',
      amount: amount || 0,
      currency: currency || 'USD',
      description:'subscription renewal',
      status: status || 'succeeded',
      provider,
      userId: userId!, // userId is guaranteed to be present here due to checks above
      productId: plan.id,
      productType: 'subscription'
    })
    if (!isSuccess) {
      //已处理
      logger.warn(`payment record for order ${orderId} has been processed`)
      return
    }

    // 更新订阅

    await subscriptionService.continueSubscription(
      existingSubscription.id,
      currentPeriodStart!,
      currentPeriodEnd!,
      this.tx
    )

    //积分账号增加订阅积分
    await creditService.addCredits(this.tx,
      userId,
      plan.creditsIncluded,
      'subscription',
      plan.id.toString()
    )


    //logger.info(`Successfully processed subscription.paid for subscription ${subscriptionId}`)


  }

  /***
   * 订阅取消事件
   */
  async handleSubscriptionCanceledWithTx() {

    const { provider, subscriptionId } = this.eventOrPayload

    //logger.info(`Processing subscription.canceled: ${subscriptionId}`)

    const existingSubscription = await this.tx.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.subscriptionId, subscriptionId!),
        eq(subscriptions.provider, provider)
      )
    })
    if (!existingSubscription) {
      logger.warn("subscription  ${subscriptionId} not found")
      return
    }



    // Update subscription status using transaction
    await this.tx
      .update(subscriptions)
      .set({
        status: 'canceled',
        canceledAt: new Date(),
        cancelAtPeriodEnd: 'yes',
        updatedAt: new Date()
      })
      .where(and(
        eq(subscriptions.subscriptionId, subscriptionId!),
        eq(subscriptions.provider, provider)
      ))

    //logger.info(`Successfully processed subscription.canceled for subscription ${subscriptionId}`)

  }


    /***
   * 订阅过期事件
   * 当前计费周期已结束且未收到新付款，该订阅已过期。在此阶段可能会进行付款重试，只有当状态变更为"已取消"时，订阅状态才会最终终止。
   */
  async handleSubscriptionExpiredWithTx() {

    const { provider, subscriptionId } = this.eventOrPayload
    if(!subscriptionId){
      logger.warn("process subscription expired ignore:subscriptionId is empty")
      return
    }
    //logger.info(`Processing subscription.canceled: ${subscriptionId}`)

    const existingSubscription = await this.tx.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.subscriptionId, subscriptionId!),
        eq(subscriptions.provider, provider)
      )
    })
    if (!existingSubscription) {
      logger.warn("subscription  ${subscriptionId} not found")
      return
    }



    // Update subscription status using transaction
    await this.tx
      .update(subscriptions)
      .set({
        status: 'expired',
        canceledAt: new Date(),
        updatedAt: new Date()
      })
      .where(and(
        eq(subscriptions.subscriptionId, subscriptionId!),
        eq(subscriptions.provider, provider)
      ))

    //logger.info(`Successfully processed subscription.canceled for subscription ${subscriptionId}`)

  }



}


