import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import { eq } from 'drizzle-orm'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '@@/shared/types/api'
import { logger } from '~~/server/utils/logger'
import { ValidateError } from '~~/server/utils/error'

export default defineEventHandler(async (event) => {
  try {
    const taskId = parseInt(getRouterParam(event, 'id') || '0')

    if (!taskId || taskId <= 0) {
      throw new ValidateError('Invalid task ID')
    }

    const task = await db
      .select({ outputData: tasks.outputData })
      .from(tasks)
      .where(eq(tasks.id, taskId))
      .limit(1)

    if (!task || task.length === 0) {
      throw new ValidateError('Task not found')
    }

    return createSuccessResponse(task[0].outputData)
  } catch (error: any) {
    if (error instanceof ValidateError) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        error.message
      )
    }
    logger.error('Error in task output data API:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR
    )
  }
})
