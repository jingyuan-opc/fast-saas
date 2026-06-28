/**
 * Get Credit Transactions API
 * Returns paginated credit transaction history with filtering options
 */

import { CreditService } from '@@/server/services/billing/credit.service'
import { getUserFromSession } from '@@/server/utils/session'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'


const creditService = new CreditService()

export default defineEventHandler(async (event) => {
  try {
    // Get authenticated user
    const user = await getUserFromSession(event)
    //logger.info(`Fetching credit transactions for user ${user.id}`)

    // Get query parameters for pagination and filtering
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 20
    const type = query.type as string | undefined
    const source = query.source as string | undefined
    const startDate = query.startDate ? parseInt(query.startDate as string) : undefined
    const endDate = query.endDate ? parseInt(query.endDate as string) : undefined

    // Build filter options
    const options: any = { page, limit }
    if (type) options.type = type
    if (startDate) options.startDate = startDate
    if (endDate) options.endDate = endDate

    // Get transactions from service layer
    const response = await creditService.getCreditTransactions(user.id, options)

    //logger.info(`Successfully retrieved ${response.items.length} transactions for user ${user.id}`)
    return createSuccessResponse(response, 'Credit transactions retrieved successfully')

  } catch (error: any) {
    logger.error('Error in credit transactions API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || 'Failed to retrieve credit transactions'
    )
  }
})
