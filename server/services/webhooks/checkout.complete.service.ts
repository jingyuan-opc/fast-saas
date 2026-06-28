/**
 * Payment Service
 * Handles Creem payment integration and payment processing
 * Clean architecture with proper separation of concerns
 */

import { db } from '~~/server/database/client'
import { payments, pricingPlans, creditPackages, webhookEvents, subscriptions } from '~~/server/database/schema/schema'
import { eq, and } from 'drizzle-orm'
import { subscriptionService } from '~~/server/services/billing/subscription.service'
import { creditService } from '~~/server/services/billing/credit.service'
import { billingHistoryService } from '@@/server/services/billing/billing-history.service'

import { logger } from '@@/server/utils/logger'

import type {
  NormalizedWebhookPayload,
  WebhookEvent
} from '~~/server/support/payment/types'

/**
 * Payment service class
 * Implements payment processing and Creem integration
 */
export class CheckoutComleteEventService {

  eventOrPayload: NormalizedWebhookPayload

  tx: any

  constructor(data: NormalizedWebhookPayload, tx: any) {
    this.eventOrPayload = data
    this.tx = tx
  }



  /**
   * Handle checkout.completed event with transaction support
   */
  async handleCheckoutCompletedWithTx() {

    const { provider, productType, subscriptionId } = this.eventOrPayload

    // logger.info(`Processing checkout.completed: ${orderId} (${provider})`)

    if (productType == 'credit_package') {
      await this.handleCreditPackage()
    } else if (productType === 'subscription') {
      if (subscriptionId) {
        await this.handleSubscription()
      } else {
        logger.warn(`Skipping checkout.completed for create subscription without subscriptionId (provider: ${provider})`)
        return
      }
    } else {
      logger.warn(`Skipping checkout.completed for unknown product type: ${productType}`)

    }

    //logger.info(`Successfully processed checkout.completed for order ${orderId}`)
  }

  private async handleCreditPackage() {
    const { orderId, userId, status, metadata, thirdBillNo } = this.eventOrPayload
    const packageId = metadata?.packageId || ''
    // 查询积分包信息
    const productInfo = await this.tx.query.creditPackages.findFirst({
      where: eq(creditPackages.id, packageId)
    })
    if (!productInfo) {
      logger.error(`credit package product not found: ${packageId}`)
      throw new Error(`credit package product not found: ${packageId}`)
    }

    const success = await billingHistoryService.updatePaymentStatus(this.tx, orderId || '', status || 'succeeded', thirdBillNo)
    if (success) {
      //积分账号增加订阅积分

      await creditService.addCredits(this.tx,
        userId!,
        productInfo.credits,
        'purchased',
        packageId
      )
    } else {
      //已处理
      logger.warn(`payment record for order ${orderId} has been processed`)
    }
  }

  private async handleSubscription() {
    const { provider, userId, productId, subscriptionId, currentPeriodStart, currentPeriodEnd, orderId, status, metadata, thirdBillNo } = this.eventOrPayload

    if (!productId) {
      logger.warn(`productId is empty,subscriptionId: ${subscriptionId}`)
      return
    }
    const planId = metadata?.planId || ''
    const plan = await this.tx.query.pricingPlans.findFirst({
      where: eq(pricingPlans.id, planId!)
    })
    if (!plan) {
      logger.warn(`plan not found,productId: ${productId}`)
    }
    //更新订单状态
    const success = await billingHistoryService.updatePaymentStatus(this.tx, orderId || '', status || 'succeeded', thirdBillNo)

    if (success) {
      //首次购买订阅计划时创建订阅数据
      await subscriptionService.createSubscription(
        userId!,
        plan.id, // Use internal plan ID
        subscriptionId!,
        provider,
        currentPeriodStart!,
        currentPeriodEnd!,
        this.tx
      )
      //积分账号增加订阅积分
      await creditService.addCredits(this.tx,
        userId!,
        plan.creditsIncluded,
        'subscription',
        plan.id.toString()
      )
    } else {
      //已处理
      logger.warn(`payment record for order ${orderId} has been processed`)
    }

  }



}


