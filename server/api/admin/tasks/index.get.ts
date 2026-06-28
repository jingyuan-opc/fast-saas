import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import { eq, and, desc, gte, lt, sql,count } from 'drizzle-orm'
import { PaginationParams } from '@@/shared/types/page';
import { paginateQuery } from '~~/server/support/pagination.service'
import { createSuccessResponse } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'
import { createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event)
    const page = parseInt(query.page as string || '1')
    const limit = parseInt(query.limit as string || '20')
    const status = query.status as string || undefined
    const taskType = query.taskType as string || undefined
    const startDate = query.startDate as string || undefined
    const endDate = query.endDate as string || undefined

    const paginationParams = new PaginationParams({
      page,
      size: limit
    })

    const conditions = []

    if (status && status !== 'all') {
      conditions.push(eq(tasks.status, status))
    }

    if (taskType) {
      conditions.push(eq(tasks.taskType, taskType))
    }

    if (startDate) {
      conditions.push(gte(tasks.createdAt, new Date(parseInt(startDate))))
    }

    if (endDate) {
      conditions.push(lt(tasks.createdAt, new Date(parseInt(endDate))))
    }

    const result = await paginateQuery(
      paginationParams,
      async (offset: number, limit: number) => {
        return await db
          .select({
            id: tasks.id,
            userId: tasks.userId,
            taskType: tasks.taskType,
            status: tasks.status,
            inputData: tasks.inputData,
            finallyResult: tasks.finallyResult,
            errorMessage: tasks.errorMessage,
            priority: tasks.priority,
            retryCount: tasks.retryCount,
            maxRetries: tasks.maxRetries,
            timeoutSeconds: tasks.timeoutSeconds,
            creditsRefunded: tasks.creditsRefunded,
            createdAt: tasks.createdAt,
            updatedAt: tasks.updatedAt,
            startedAt: tasks.startedAt,
            completedAt: tasks.completedAt
          })
          .from(tasks)
          .where(and(...conditions))
          .orderBy(desc(tasks.id))
          .limit(limit)
          .offset(offset)
      },
      async () => {
        const countResult = await db
          .select({ value: count() })
          .from(tasks)
          .where(and(...conditions))

        return countResult[0]?.value
      }
    )

    return createSuccessResponse(result)
  } catch (error: any) {
    logger.error('Error in tasks list API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR
    )
  }
})