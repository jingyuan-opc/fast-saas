import { analyticsService } from '~~/server/services/admin/analytics.service'
import { logger } from '~~/server/utils/logger'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '~~/shared/types/api'
import { ValidateError } from '~~/server/utils/error'

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const timeRange = (query.timeRange as string) || '30d'
    const startDate = query.startDate as string
    const endDate = query.endDate as string
    const granularity = (query.granularity as string) || 'daily'

    const analyticsData = await analyticsService.getAnalyticsData(
      timeRange,
      startDate,
      endDate,
      granularity
    )

    return createSuccessResponse(analyticsData)

  } catch (error: any) {
    if (error instanceof ValidateError) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        error.message
      )
    }
    logger.error('Error in analytics API:', error)
    
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR
    )
  }
})
