/**
 * Payment Service
 * Handles Creem payment integration and payment processing
 * Clean architecture with proper separation of concerns
 */

import { db } from '~~/server/database/client'
import { redisService } from '~~/server/support/redis.service'

import { payments, Payment } from '~~/server/database/schema/schema'

import { eq, and } from 'drizzle-orm'
import { CheckoutComleteEventService } from '~~/server/services/webhooks/checkout.complete.service'
import { SubscriptionLifecycleEventService } from '~~/server/services/webhooks/subscription.lifecycle.service'

import { logger } from '@@/server/utils/logger'

import type {
  WebhookEvent
} from '~~/server/support/payment/types'

/**
 * Payment service class
 * Implements payment processing and Creem integration
 */
export class PaymentService {

  /**
   * Process webhook event from any payment provider
   * Ensures idempotency by tracking processed events with database transaction
   */
  async processWebhookEvent(webhookEvent: WebhookEvent): Promise<void> {

    const eventId = webhookEvent.id
    const eventType = webhookEvent.type
    const provider = webhookEvent.provider!
    const payload = webhookEvent.payload // Normalized payload

    if (!eventId || !eventType) {
      logger.error('Invalid webhook event data: missing id or type')
      return
    }

    logger.info(`[${provider}] Processing webhook event: ${eventType}:`, webhookEvent.payload)
    const providerEnableEventTypes: Record<string, string[]> = {
      'alipay': ['checkout.completed'],
      'wechatpay': ['checkout.completed'],
      'creem': ['checkout.completed', 'subscription.paid', 'subscription.canceled', 'subscription.expired'],
      'stripe': ['checkout.session.completed', 'invoice.paid', 'customer.subscription.deleted', 'invoice.payment_failed']

    }


    if (!providerEnableEventTypes[provider]?.includes(eventType)) {
      logger.warn(`Unhandled webhook event type: ${eventType}`)
      return  // Return true for unhandled events to prevent retries
    }

    //增加Redis锁，防止并发处理
    const lockKey = `webhook_event_lock:${provider}-${payload.thirdBillNo || eventId}`
    const lockAcquired = await redisService.getRedisClient().set(lockKey, '1', 'EX', 20, 'NX')

    if (!lockAcquired) {
      logger.warn(`Webhook event ${eventId} is already being processed, skipping`)
      throw new Error("Webhook event is already being processed")
    }

    const isCancleOrExpiredEvent = (provider == 'creem' && (eventType == 'subscription.canceled' || eventType == 'subscription.expired')) || (provider == 'stripe' && (eventType == 'customer.subscription.deleted' || eventType == 'invoice.payment_failed'))
    if (isCancleOrExpiredEvent) {
      //取消订阅不需要处理订单状态相关
    } else {
      // Query payment record by order number
      const conditions = []
      if (payload.productType == 'credit_package') {
        //积分购买各平台都能取到内部订单号
        if (payload.orderId) {
          conditions.push(eq(payments.orderNo, payload.orderId))
        }
      } else {
        //订阅续费并不会事先产生内部订单号，需要通过外部单号查询
        if (payload.thirdBillNo) {
          conditions.push(eq(payments.providerId, payload.thirdBillNo))
        }

      }
      if (conditions.length == 0) {
        logger.warn(`缺少订单号或第三方订单号`)
        throw new Error('缺少订单号或第三方订单号')
      }
      conditions.push(eq(payments.provider, provider))

      const paymentResults = await db
        .select({
          status: payments.status,
        })
        .from(payments)
        .where(and(...conditions))
        .limit(1)

      const payment = paymentResults[0]
      if (!payment) {
        //订阅的自动续费事先不会有payments记录
      } else {
        if (payment.status == 'succeeded') {
          //已处理过
          logger.warn(`payment record for order ${payload.orderId || payload.thirdBillNo} has been processed`)
          return
        }
      }
    }

    // Use database transaction to ensure atomic idempotency check and processing
    await db.transaction(async (tx: any) => {

      if ((provider == 'alipay' && eventType === 'checkout.completed') || (provider == 'creem' && eventType == 'checkout.completed') || (provider == 'stripe' && eventType === 'checkout.session.completed') || (provider == 'wechatpay' && eventType === 'checkout.completed')) {
        // Handle one-time purchase or initial subscription payment via checkout
        // 一次性购买产品的支付完成处理
        let checkoutEventHander = new CheckoutComleteEventService(payload, tx)
        await checkoutEventHander.handleCheckoutCompletedWithTx()
      } else if ((provider == 'creem' && eventType === 'subscription.paid') || (provider == 'stripe' && eventType === 'invoice.paid')) {
        // Handle subscription payment (initial or recurring)
        //stripe invoice.paid只处理订阅续费,因为无法从其中获取userId。首次订阅需要在checkout.session.completed中处理
        let subscriptionEventHander = new SubscriptionLifecycleEventService(payload, tx)
        await subscriptionEventHander.handleSubscriptionPaidWithTx()
      } else if ((provider == 'creem' && eventType === 'subscription.canceled') || (provider == 'stripe' && eventType == 'customer.subscription.deleted')) {
        let subscriptionEventHander = new SubscriptionLifecycleEventService(payload, tx)
        await subscriptionEventHander.handleSubscriptionCanceledWithTx()
      } else if ((provider == 'creem' && eventType === 'subscription.expired') || (provider == 'stripe' && eventType == 'invoice.payment_failed')) {
        let subscriptionEventHander = new SubscriptionLifecycleEventService(payload, tx)
        await subscriptionEventHander.handleSubscriptionExpiredWithTx()
      }

    })
  }



}

/**
 * Singleton instance of PaymentService
 */
export const paymentService = new PaymentService()

export default paymentService
