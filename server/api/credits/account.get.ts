/**
 * Get User Credit Account API
 * Returns user's complete credit account information including balances and statistics
 */

import { CreditService } from '@@/server/services/billing/credit.service'
import { getUserFromSession } from '@@/server/utils/session'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { CreditAccountResponse, CreditAccount } from '@@/shared/types/billing'
import { createFrom } from '~~/server/utils/object'
import { logger } from '@@/server/utils/logger'


const creditService = new CreditService()

export default defineEventHandler(async (event) => {
  try {
    // Get authenticated user
    const user = await getUserFromSession(event)
    //logger.info(`Fetching credit account for user ${user.id}`)

    // Get credit account from service layer
    const { account } = await creditService.getCreditAccount(user.id)

    // If account doesn't exist, return default empty account
    if (!account) {
      const defaultAccount = new CreditAccountResponse({
        account: new CreditAccount()
      })

      // Set the values manually
      defaultAccount.account.id = 0
      defaultAccount.account.userId = user.id
      defaultAccount.account.totalBalance = 0
      defaultAccount.account.purchasedBalance = 0
      defaultAccount.account.subscriptionBalance = 0
      defaultAccount.account.totalEarned = 0
      defaultAccount.account.totalSpent = 0
      defaultAccount.account.lastEarnedAt = new Date()
      defaultAccount.account.lastSpentAt = new Date()
      defaultAccount.account.createdAt = new Date()
      defaultAccount.account.updatedAt = new Date()

      return createSuccessResponse(defaultAccount, 'Credit account retrieved successfully')
    }

    // Transform database model to shared type
    const creditAccount = new CreditAccountResponse({
      account: createFrom(CreditAccount, account as Record<string, unknown>)
    })

   // logger.info(`Successfully retrieved credit account for user ${user.id}`)
    return createSuccessResponse(creditAccount, 'Credit account retrieved successfully')

  } catch (error: any) {
    logger.error('Error in credit account API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || 'Failed to retrieve credit account'
    )
  }
})
