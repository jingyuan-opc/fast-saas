/**
 * Payment Status Service
 * Handles payment status queries for polling
 * Clean architecture with proper separation of concerns
 */

import { db } from '~~/server/database/client'
import { payments } from '~~/server/database/schema/schema'
import { eq } from 'drizzle-orm'
import { logger } from '@@/server/utils/logger'
import { getPaymentProvider } from '@@/server/support/payment/factory'
import type { PaymentStatusResponse } from '@@/shared/types/billing'
import { CheckoutComleteEventService } from '~~/server/services/webhooks/checkout.complete.service'
import { SubscriptionLifecycleEventService } from '~~/server/services/webhooks/subscription.lifecycle.service'


import type {
  NormalizedWebhookPayload
} from '~~/server/support/payment/types'
import { rs } from 'qiniu'




/**
 * Payment Status Service class
 * Handles payment order status queries
 */
export class PaymentStatusService {

  /**
   * Get payment status by order number
   * Returns order status for polling from frontend
   *
   * @param orderNo - The unique order number
   * @returns Payment status with paid status, product info
   */
  async getPaymentStatus(orderNo: string): Promise<PaymentStatusResponse> {
    if (!orderNo) {
      throw new Error('Order number is required')
    }

    // Query payment record by order number
    const paymentResults = await db
      .select()
      .from(payments)
      .where(eq(payments.orderNo, orderNo))
      .limit(1)

    const payment = paymentResults[0]

    if (!payment) {
      logger.warn(`Payment not found for order no: ${orderNo}`)
      // Return pending status if payment not found yet
      throw new Error('Payment not found')
    }

    // Normalize status and determine if paid
    let normalizedStatus: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded'
    let isPaid = false

    switch (payment.status) {
      case 'succeeded':
      case 'success':
      case 'completed':
        normalizedStatus = 'succeeded'
        isPaid = true
        break

      default:
        normalizedStatus = payment.status
        break
    }
    // For pending status, query provider for actual status
    if (normalizedStatus === 'pending' && payment.provider) {
      try {
        const provider = getPaymentProvider(payment.provider as any)
        let thirdBillNo=payment.providerId
        if(payment.provider=='stripe'){
          thirdBillNo=payment.metadata?.sessionId || ''
        }
        const statusResult = await provider.checkOrderStatus({

          orderId: payment.orderNo,
          thirdBillNo: payment.providerId || undefined
        })
        isPaid = statusResult.paid
        if (statusResult.paid) {
          normalizedStatus = 'succeeded'
          if (payment.productType === 'credit_package') {
            //主动查询订单状态成功后，只处理积分包订单，因为订阅处理目前不能获取到足够的数据,主要是为了演示支付宝付款，沙箱环境没有主动回调
            await db.transaction(async (tx: any) => {
              // const { orderId, userId,  productId, status, metadata, thirdBillNo } = this.eventOrPayload
              const payload: NormalizedWebhookPayload = {
                productType: payment.productType,
                provider: payment.provider,
                orderId: payment.orderNo,
                thirdBillNo: statusResult.thirdBillNo||payment.providerId,
                userId: payment.userId,
                status: 'succeeded',
                metadata: {
                  packageId: payment.productId
                }
              }
              let checkoutEventHander = new CheckoutComleteEventService(payload, tx)
              await checkoutEventHander.handleCheckoutCompletedWithTx()
            })
          }
        }
      } catch (error) {
        logger.error(`Error checking order status with ${payment.provider}:`, error)
        // Keep pending status if provider query fails
      }
    }



    logger.info(`Payment status query: ${orderNo} -> ${normalizedStatus}, paid: ${isPaid}`)

    return {
      status: normalizedStatus,
      paid: isPaid,
      productType: payment.productType
    }
  }
}

/**
 * Singleton instance of PaymentStatusService
 */
export const paymentStatusService = new PaymentStatusService()

export default paymentStatusService
