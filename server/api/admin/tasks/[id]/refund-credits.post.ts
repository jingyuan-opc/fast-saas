import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import { eq, and } from 'drizzle-orm'
import { creditService } from '~~/server/services/billing/credit.service'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
  // Get task ID from params
  const taskId = parseInt(event.context.params?.id || '0')
  if (!taskId) {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      'Task ID is required'
    )
  }

  // Check if task exists
  const [task] = await db
    .select()
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1)

  if (!task) {
    return createErrorResponse(
      HttpStatus.NOT_FOUND,
      'Task not found'
    )
  }

  // Only allow refund for failed tasks
  if (task.status !== 'failed') {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      'Only failed tasks can have credits refunded'
    )
  }

  // Check if credits have already been refunded
  if (task.creditsRefunded === 'yes') {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      '积分已退过'
    )
  }

  // Get credits to refund from inputData.metadata.credits
  let creditsToRefund = 0
  try {
    if (task.inputData && typeof task.inputData === 'object' && task.inputData.metadata) {
      creditsToRefund = parseInt(task.inputData.metadata.credits || '0')
    }
  } catch {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      'Failed to parse credits from task input data'
    )
  }

  if (creditsToRefund <= 0) {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      '该任务无积分可退'
    )
  }

  // Refund credits
  await creditService.refundCredits(
    task.userId,
    creditsToRefund,
    'task_error_refund',
    taskId.toString(),
    'task'
  )

  // Update task to mark credits as refunded
  const [updateResult] = await db
    .update(tasks)
    .set({
      creditsRefunded: 'yes',
      updatedAt: new Date()
    })
    .where(and(
      eq(tasks.id, taskId),
      eq(tasks.creditsRefunded, 'no') // Ensure credits haven't been refunded yet
    ))

  if ('affectedRows' in updateResult && updateResult.affectedRows === 0) {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      '积分退款并发错误.请重试'
    )
  }

  return createSuccessResponse(
    
  )
})