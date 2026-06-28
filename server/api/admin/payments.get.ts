import { defineEventHandler, getQuery } from 'h3'
import { db } from '~~/server/database/client'
import { payments } from '~~/server/database/schema/schema'
import { eq, and, gte, lte, desc,count } from 'drizzle-orm'
import { PaginationParams } from '@@/shared/types/page'
import { paginateQuery } from '~~/server/support/pagination.service'
import { createSuccessResponse } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
  // Get query parameters
  const query = getQuery(event)
  const page = parseInt(query.page as string || '1')
  const limit = parseInt(query.limit as string || '20')
  const startDate = query.startDate as string || undefined
  const endDate = query.endDate as string || undefined

  // Create pagination params
  const paginationParams = new PaginationParams({
    page,
    size: limit
  })

  // Build conditions
  const conditions = []

  // Add date filters if provided
  if (startDate) {
    conditions.push(gte(payments.createdAt, new Date(startDate)))
  }

  if (endDate) {
    // 将结束日期设置为当天的23:59:59
    const endDateTime = new Date(endDate)
    endDateTime.setHours(23, 59, 59, 999)
    conditions.push(lte(payments.createdAt, endDateTime))
  }

  // Use the generic paginateQuery function
  const result = await paginateQuery(
    paginationParams,
    async (offset: number, limit: number) => {
      // Query for paginated payments
      return await db
        .select()
        .from(payments)
        .where(and(...conditions))
        .orderBy(desc(payments.createdAt))
        .limit(limit)
        .offset(offset)
    },
    async () => {
      // Query for total count
      const countResult = await db
        .select({ value: count() })
        .from(payments)
        .where(and(...conditions))
      console.log(countResult)
      let ct= countResult[0].value

      return ct
    }
  )

  return createSuccessResponse(result)
})