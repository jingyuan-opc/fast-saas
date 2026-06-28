/**
 * Credit Service
 * Handles credit account management, transactions, and consumption with smart logic
 * Clean architecture with proper separation of concerns
 */
import dayjs from 'dayjs'
import { db } from '~~/server/database/client'
import { getPaymentProvider } from '@@/server/support/payment'
import {
  creditAccounts,
  creditTransactions,
  creditPackages,
  subscriptionUsage,
  creditPurchasedUsage,
  subscriptions, payments
} from '~~/server/database/schema/schema'
import { eq, and, desc, gte, lt, sql } from 'drizzle-orm'
import { createFrom, createArrayFrom } from '~~/server/utils/object'
import { generateOrderNoWithPrefix } from '~~/server/utils/order'
import type { PaginatedResult } from '@@/shared/types/page';
import { PaginationParams } from '@@/shared/types/page';
import { paginateQuery } from '~~/server/support/pagination.service'
import type {
  CreditAccount,
  CreditPackage
} from '~~/server/database/schema/schema'
import { CreditPackage as SharedCreditPackage, CreditTransaction, CheckoutResponse } from '@@/shared/types/billing'
import { logger } from '@@/server/utils/logger'



/**
 * Credit service class
 * Implements credit account and transaction business logic
 */
export class CreditService {


  /**
   * Get user's credit account
   */
  async getCreditAccount(userId: number): Promise<{ account: CreditAccount | null }> {
    const results = await db
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .limit(1)

    const account = results[0] || null
    return { account }
  }

  /**
   * Get paginated credit transactions with filtering options
   */
  async getCreditTransactions(
    userId: number,
    options?: {
      page?: number
      limit?: number
      type?: string
      source?: string
      startDate?: number
      endDate?: number
    }
  ): Promise<PaginatedResult<CreditTransaction>> {
    // Create pagination params
    const paginationParams = new PaginationParams({
      page: options?.page || 1,
      size: options?.limit || 20
    })

    // Build conditions
    const conditions = [eq(creditTransactions.userId, userId)]

    // Add type filter if provided
    if (options?.type && options.type !== 'all') {
      conditions.push(eq(creditTransactions.type, options.type))
    }

    // Add source filter if provided
    // if (options?.source) {
    //   conditions.push(eq(creditTransactions.source, options.source))
    // }

    // Add date filters if provided
    if (options?.startDate) {
      conditions.push(gte(creditTransactions.createdAt, new Date(options.startDate)))
    }

    if (options?.endDate) {
      conditions.push(lt(creditTransactions.createdAt, new Date(options.endDate)))
    }

    // Use the generic paginateQuery function
    const result = await paginateQuery(
      paginationParams,
      async (offset: number, limit: number) => {
        // Query for paginated transactions
        const transactions = await db
          .select()
          .from(creditTransactions)
          .where(and(...conditions))
          .orderBy(desc(creditTransactions.id))
          .limit(limit)
          .offset(offset)

        // Transform database models to shared types
        return createArrayFrom(CreditTransaction, transactions)
      },
      async () => {
        // Query for total count
        const [{ count: total = 0 } = {}] = await db
          .select({ count: sql<number>`COUNT(*)` })
          .from(creditTransactions)
          .where(and(...conditions))

        return total
      }
    )

    return result
  }

  /**
   * Get active credit packages with proper type conversion
   * Returns packages in the format expected by the frontend
   */
  async getActiveCreditPackages(): Promise<SharedCreditPackage[]> {
    // Query all active credit packages ordered by sort order
    const packages: CreditPackage[] = await db
      .select()
      .from(creditPackages)
      .where(eq(creditPackages.isActive, 'active'))
      .orderBy(creditPackages.sortOrder)

    // Convert database types to shared types with proper handling of null values
    return packages.map(pkg => {
      return createFrom(SharedCreditPackage, pkg)
    })
  }

  /**
   * Create checkout session for credit package purchase
   * @param userId User ID
   * @param packageId Credit package ID
   * @param provider Payment provider (required)
   * @param plat Platform identifier 'h5' | 'pc' | 'mobile' (optional)
   */
  async createCreditPackageCheckout(
    userId: number,
    packageId: number,
    provider: string,
    plat?: string
  ): Promise<CheckoutResponse> {
    const creditPackage = await this.getCreditPackageById(packageId)
    if (!creditPackage) {
      throw new Error(`credit package not found: ${packageId}`)
    }

    if (creditPackage.isActive !== 'active') {
      throw new Error(
        'Credit package is not available for purchase')
    }

    // 验证 provider 是否在 enableProviders 中
    const enableProviders = (creditPackage.enableProviders || []) as Array<{ code: string; productId: string }>
    const enabledProvider = enableProviders.find(p => p.code === provider)

    if (!enabledProvider) {
      throw new Error(`Payment provider ${provider} is not available for this credit package`)
    }

    if (!enabledProvider.productId) {
      throw new Error(`Credit package configuration error: missing product ID for provider ${provider}`)
    }

    // Generate unique order number
    const orderNo = generateOrderNoWithPrefix(`${userId}_`)

    // 调用Payment Provider API创建结账会话
    // 支持PC端和移动端支付
    const checkoutSession = await getPaymentProvider(provider as any).createCheckoutSession({
      userId,
      productId: enabledProvider.productId,
      productType: 'credit_package',
      amount: creditPackage.price,
      metadata: {
        packageId: packageId.toString()
      },
      successUrl: `${process.env.SITE_DOMAIN}/payment-result?orderNo=${orderNo}`,
      mode: 'payment',
      plat: plat || 'pc',
      orderNo: orderNo
    })

    // Create payment record with pending status
    await db.insert(payments).values({
      orderNo,
      userId,
      productId: packageId,
      productType: 'credit_package',
      amount: creditPackage.price,
      currency: creditPackage.currency || 'USD',
      status: 'pending',
      provider,
      providerId: checkoutSession.id,
      note:"purchase credits",
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // 返回结账URL
    return createFrom(CheckoutResponse, {
      checkoutUrl: String(checkoutSession.checkoutUrl || ''),
      sessionId: String(checkoutSession.id || ''),
      provider: checkoutSession.provider,
      plat: checkoutSession.plat,
      orderNo: orderNo
    })
  }

  /**
   * Get credit package by ID
   */
  async getCreditPackageById(packageId: number): Promise<CreditPackage | null> {
    const results = await db
      .select()
      .from(creditPackages)
      .where(eq(creditPackages.id, packageId))
      .limit(1)

    return results[0] || null
  }

  /**
   * Consume credits from user account with optimistic locking
   * Smart consumption:优先消耗订阅积分
   * Uses optimistic locking for data consistency
   */
  async consumeCredits(
    userId: number,
    source: string,
    creditsToConsume: number,
    dbclient: typeof db,
    referenceId?: string,
    referenceType?: string,
    description?: string
  ): Promise<void> {
    // Get user's credit account with current version
    const accountResults = await dbclient
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .limit(1)

    const account = accountResults[0]
    if (!account) {
      throw new Error('Insufficient credits')
    }

    // Check if user has enough credits
    if (account.totalBalance < creditsToConsume) {
      throw new Error('Insufficient credits')
    }

    // Smart consumption logic:优先消耗订阅积分，再消耗购买积分
    const subscriptionCreditsToConsume = Math.min(
      account.subscriptionBalance,
      creditsToConsume
    )
    const purchasedCreditsToConsume = creditsToConsume - subscriptionCreditsToConsume

    const newSubscriptionBalance = account.subscriptionBalance - subscriptionCreditsToConsume
    const newPurchasedBalance = account.purchasedBalance - purchasedCreditsToConsume
    const newTotalBalance = newSubscriptionBalance + newPurchasedBalance
    const newVersion = account.version + 1
    await dbclient.transaction(async (trx) => {
      // Update account with optimistic locking - check version and increment it
      const [updateResult] = await trx
        .update(creditAccounts)
        .set({
          totalBalance: newTotalBalance,
          subscriptionBalance: newSubscriptionBalance,
          purchasedBalance: newPurchasedBalance,
          totalSpent: account.totalSpent + creditsToConsume,
          lastSpentAt: new Date(),
          updatedAt: new Date(),
          version: newVersion,
        })
        .where(and(
          eq(creditAccounts.id, account.id),
          eq(creditAccounts.version, account.version) // Optimistic lock condition
        ))

      // Check if update was successful (affected rows should be 1)
      if (!updateResult || 'affectedRows' in updateResult && updateResult.affectedRows === 0) {
        throw new Error('Optimistic lock conflict: Credit account was modified by another transaction')
      }

      // Record transaction
      await this.recordTransaction(trx, {
        userId,
        accountId: account.id,
        type: 'out',
        source: source,
        amount: -creditsToConsume, // Negative for spending
        balanceAfter: newTotalBalance,
        subscriptionBalanceAfter: newSubscriptionBalance,
        purchasedBalanceAfter: newPurchasedBalance,
        description: description || `Consumed ${creditsToConsume} for ${referenceType || source}`,
        referenceId: referenceId || null,
        referenceType: referenceType || 'usage',
        createdAt: new Date()
      })

      // Record usage with subscription and purchase breakdown
      await this.recordUsage(trx, userId, source, subscriptionCreditsToConsume, purchasedCreditsToConsume, referenceId)
    })
  }


  /**
   * Add credits to user account with optimistic locking (from purchase or subscription)
   * Uses optimistic locking for data consistency
   */
  async addCredits(
    trx: typeof db,
    userId: number,
    credits: number,
    source: string = 'subscription|purchased',
    referenceId?: string,
    referenceType?: string

  ): Promise<void> {
    await this.ensureCreditAccount(userId, trx)
    // Get user's credit account with current version
    const accountResults = await trx
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .limit(1)

    const account = accountResults[0]
    if (!account) {
      logger.error(`Credit account not found for user ${userId}`)
      throw new Error('Credit account not found')
    }

    // Determine which balance to add to
    const isSubscription = source === 'subscription'
    const newSubscriptionBalance = isSubscription ? credits : account.subscriptionBalance
    const newPurchasedBalance = account.purchasedBalance + (isSubscription ? 0 : credits)
    const newTotalBalance = newSubscriptionBalance + newPurchasedBalance
    const newVersion = account.version + 1

    // Update account with optimistic locking - check version and increment it

    const [updateResult] = await trx
      .update(creditAccounts)
      .set({
        totalBalance: newTotalBalance,
        subscriptionBalance: newSubscriptionBalance,
        purchasedBalance: newPurchasedBalance,
        totalEarned: account.totalEarned + credits,
        lastEarnedAt: new Date(),
        updatedAt: new Date(),
        version: newVersion,
      })
      .where(and(
        eq(creditAccounts.id, account.id),
        eq(creditAccounts.version, account.version) // Optimistic lock condition
      ))

    // Check if update was successful (affected rows should be 1)
    if (!updateResult || 'affectedRows' in updateResult && updateResult.affectedRows === 0) {
      throw new Error('Optimistic lock conflict: Credit account was modified by another transaction')
    }

    // Record transaction
    await this.recordTransaction(trx, {
      userId,
      accountId: account.id,
      type: 'in',
      source,
      amount: credits,
      balanceAfter: newTotalBalance,
      subscriptionBalanceAfter: newSubscriptionBalance,
      purchasedBalanceAfter: newPurchasedBalance,
      description: `Added ${credits} from ${referenceType || source}`,
      referenceId: referenceId || null,
      referenceType: referenceType,
      createdAt: new Date()
    })
    //logger.info(`add ${credits} credits for user ${userId} from ${source}`)

  }


  /**
   * Create or ensure credit account exists for user
   */
  async ensureCreditAccount(userId: number, tx: typeof db): Promise<void> {
    const existingAccount = await tx
      .select({ id: creditAccounts.id })
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .limit(1)

    if (existingAccount.length === 0) {
      // Create new account with zero balance
      await tx.insert(creditAccounts).values({
        userId,
        totalBalance: 0,
        purchasedBalance: 0,
        subscriptionBalance: 0,
        totalEarned: 0,
        totalSpent: 0,
      })
    }
  }

  /**
   * Record a credit transaction
   */
  private async recordTransaction(tx: typeof db, transaction: typeof creditTransactions.$inferInsert): Promise<void> {
    await tx.insert(creditTransactions).values(transaction)
  }


  /**
   * Record usage in appropriate usage table with subscription and purchase breakdown
   */
  private async recordUsage(
    tx: typeof db,
    userId: number,
    operation: string,
    subscriptionCreditsConsumed: number,
    purchasedCreditsConsumed: number,
    _referenceId?: string
  ): Promise<void> {
    const period = new Date()
    period.setDate(1) // Set to first day of current month
    period.setHours(0, 0, 0, 0)

    // Check if user has active subscription
    const subscriptionResults = await tx
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          eq(subscriptions.status, 'active')
        )
      )
      .limit(1)

    const subscriptionId = subscriptionResults[0]?.id || 0

    // Record subscription usage if user has active subscription and consumed subscription credits
    if (subscriptionId > 0 && subscriptionCreditsConsumed > 0) {
      await tx.insert(subscriptionUsage).values({
        subscriptionId,
        userId,
        operation,
        period: period,
        creditsConsumed: subscriptionCreditsConsumed,
        createdAt: new Date()
      })
    }

    // Record purchased credits usage if consumed purchased credits
    if (purchasedCreditsConsumed > 0) {
      await tx.insert(creditPurchasedUsage).values({
        userId,
        operation,
        creditsConsumed: purchasedCreditsConsumed,
        createdAt: new Date()
      })
    }

  }

  /**
     * Refund credits for a failed task
     * Smart refund: 优先退还到订阅积分，如果没有活跃订阅则退还到购买积分
     * @param userId User ID
     * @param credits Credits to refund
     * @param source Source of refund
     * @param referenceId Reference ID (e.g., task ID)
     * @param referenceType Reference type (e.g., 'task_refund')
     */
  async refundCredits(
    userId: number,
    credits: number,
    source: string = 'task_refund',
    referenceId?: string,
    referenceType?: string
  ): Promise<void> {
    await this.ensureCreditAccount(userId, db)

    // Get user's credit account with current version
    const accountResults = await db
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId))
      .limit(1)

    const account = accountResults[0]
    if (!account) {
      logger.error(`Credit account not found for user ${userId}`)
      throw new Error('Credit account not found')
    }

    // Check if user has active subscription
    const subscriptionResults = await db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, userId),
          eq(subscriptions.status, 'active')
        )
      )
      .limit(1)

    const hasActiveSubscription = subscriptionResults.length > 0

    // Determine which balance to refund to
    const isSubscriptionRefund = hasActiveSubscription
    const newSubscriptionBalance = account.subscriptionBalance + (isSubscriptionRefund ? credits : 0)
    const newPurchasedBalance = account.purchasedBalance + (isSubscriptionRefund ? 0 : credits)
    const newTotalBalance = newSubscriptionBalance + newPurchasedBalance
    const newVersion = account.version + 1

    // Update account with optimistic locking
    await db.transaction(async (trx: any) => {
      const [updateResult] = await trx
        .update(creditAccounts)
        .set({
          totalBalance: newTotalBalance,
          subscriptionBalance: newSubscriptionBalance,
          purchasedBalance: newPurchasedBalance,
          totalEarned: account.totalEarned + credits,
          lastEarnedAt: new Date(),
          updatedAt: new Date(),
          version: newVersion,
        })
        .where(and(
          eq(creditAccounts.id, account.id),
          eq(creditAccounts.version, account.version) // Optimistic lock condition
        ))

      // Check if update was successful (affected rows should be 1)
      if (!updateResult || 'affectedRows' in updateResult && updateResult.affectedRows === 0) {
        throw new Error('Optimistic lock conflict: Credit account was modified by another transaction')
      }

      // Record refund transaction
      await this.recordTransaction(trx, {
        userId,
        accountId: account.id,
        type: 'in',
        source,
        amount: credits,
        balanceAfter: newTotalBalance,
        subscriptionBalanceAfter: newSubscriptionBalance,
        purchasedBalanceAfter: newPurchasedBalance,
        description: `Refund ${credits} credits for ${referenceType || source}`,
        referenceId: referenceId || null,
        referenceType: referenceType || 'refund',
        createdAt: new Date()
      })
    })
  }



  /**
   * Clean up expired credits (called periodically)
   */
  async cleanupExpiredCredits(): Promise<void> {
    // 查找到期的订阅
    const expiredTransactions = await db
      .select()
      .from(subscriptions)
      .where(
        and(
          lt(subscriptions.currentPeriodEnd, dayjs().subtract(12, 'hours').toDate())//过期时间小于当前时间前n小时
        )
      )
    logger.warn(`cleanupExpiredCredits running, found expired transactions:${expiredTransactions.length}`)
    for (const transaction of expiredTransactions) {
      // Remove expired credits from user account
      const accountResults = await db
        .select()
        .from(creditAccounts)
        .where(eq(creditAccounts.userId, transaction.userId))
        .limit(1)

      if (accountResults.length > 0) {
        const account = accountResults[0]
        if (!account) {
          continue
        }
        try {
          await db.transaction(async (trx) => {
            const [updateResult] = await trx
              .update(creditAccounts)
              .set({
                totalBalance: account.totalBalance - account.subscriptionBalance,
                subscriptionBalance: 0,
                version: account.version + 1, // Increment version for optimistic locking
                updatedAt: new Date()
              })
              .where(and(
                eq(creditAccounts.id, account.id),
                eq(creditAccounts.version, account.version) // Optimistic lock condition
              ))

            // Check if update was successful (affected rows should be 1)
            if (!updateResult || 'affectedRows' in updateResult && updateResult.affectedRows === 0) {
              throw new Error('Optimistic lock conflict: Credit account was modified by another transaction')
            }

            const updateValue = account.subscriptionBalance
            if (updateValue <= 0) {
              return
            }
            // Record expiration transaction
            await this.recordTransaction(trx, {
              userId: transaction.userId,
              accountId: account.id,
              type: 'expired',
              source: 'system',
              amount: -account.subscriptionBalance,
              balanceAfter: Math.max(0, account.totalBalance - account.subscriptionBalance),
              subscriptionBalanceAfter: 0,
              purchasedBalanceAfter: account.purchasedBalance,
              description: `Credits expired from subscription`,
              referenceId: transaction.id,
              referenceType: 'expiration',
              createdAt: new Date()
            })
          })

        } catch (error) {
          logger.error('Error processing expired subscription credits:', error)
        }
      }

    }
  }
}

export const creditService = new CreditService()
export default creditService

console.log('注册定时任务：cleanupExpiredCredits')
setInterval(() => {
  creditService.cleanupExpiredCredits()
}, 24 * 60 * 60 * 1000) // Run every 24 hours
