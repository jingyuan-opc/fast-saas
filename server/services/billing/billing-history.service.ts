/**
 * Billing History Service
 * Handles billing history queries and data processing
 * Clean architecture with proper separation of concerns
 */

import { db } from '~~/server/database/client'
import { payments, Payment } from '~~/server/database/schema/schema'
import { eq, desc, and, or } from 'drizzle-orm'
import { BillingHistoryItem } from '@@/shared/types/billing'
import type { PaginatedResult } from '@@/shared/types/page';
import { PaginationParams } from '@@/shared/types/page'
import { paginateQuery } from '~~/server/support/pagination.service'
import { createFrom } from '~~/server/utils/object'

/**
 * Billing History service class
 * Implements billing history queries and data processing
 */
export class BillingHistoryService {

  /**
   * Get user's billing history with pagination
   * Returns standardized PaginatedResult format
   */
  async getUserBillingHistory(
    userId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResult<BillingHistoryItem>> {
    // Create pagination parameters
    const paginationParams = new PaginationParams({ page, size: limit })

    // Use the generic paginateQuery function
    const result = await paginateQuery(
      paginationParams,
      async (offset: number, limit: number) => {
        // Query for paginated payments
        const paymentResults: Payment[] = await db
          .select()
          .from(payments)
          .where(eq(payments.userId, userId))
          .orderBy(desc(payments.id))
          .limit(limit)
          .offset(offset)

        // Transform payments to billing history items
        return paymentResults.map(payment => {
          const item = createFrom(BillingHistoryItem, payment)
         
          return item
        })
      },
      async () => {
        // Query for total count
        const countResult = await db
          .select({ count: payments.id })
          .from(payments)
          .where(eq(payments.userId, userId))

        return countResult.length
      }
    )

    return result
  }

  async addPaymentsRecord(tx: any, orderData: { orderId: string, amount: number, currency: string, description: string, status: string, provider: 'creem' | 'stripe' | 'alipay' | 'wechatpay', userId: number, productId: number, productType: string, thirdBillNo?: string }): Promise<boolean> {
    const { orderId, amount, currency, description, status, provider, userId, productId, productType, thirdBillNo } = orderData
    // Check if payment record already exists using transaction
    const conditions = []

    if (thirdBillNo) {
      conditions.push(eq(payments.providerId, thirdBillNo || ''))
    } else {
        throw new Error('orderId or thirdBillNo is required')
    }
    conditions.push(eq(payments.provider, provider!))
    const existingPayment = await tx
      .select()
      .from(payments)
      .where(and(...conditions))
      .limit(1)

    if (existingPayment.length == 0) {
  
      // Create payment record using transaction
      await tx.insert(payments).values({
        userId,
        productId: productId,
        productType,
        amount: String(amount), // Convert to string for varchar field
        currency,
        note: description,
        status: status,
        provider: provider,
        providerId: thirdBillNo || '',
        orderNo: orderId,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      logger.info(`add payments for user ${userId}`)
      return true
    }
    return false
  }

  //根据订单号修改订单状态及时间
  async updatePaymentStatus(tx: any, orderNo: string, status: string, thirdBillNo?: string): Promise<boolean> {
    const conditions = []
    if (orderNo) {
      conditions.push(eq(payments.orderNo, orderNo))
    } else {
      if (thirdBillNo) {
        conditions.push(eq(payments.providerId, thirdBillNo || ''))
      } else {
        throw new Error('orderId or thirdBillNo is required')
      }
    }

    const [updateResult] = await tx.update(payments)
      .set({ status, providerId: thirdBillNo || '', updatedAt: new Date() })
      .where(and(...conditions))

    if (!updateResult || 'affectedRows' in updateResult && updateResult.affectedRows <= 0) {
      return false
    }
    return true
  }
}

/**
 * Singleton instance of BillingHistoryService
 */
export const billingHistoryService = new BillingHistoryService()

export default billingHistoryService