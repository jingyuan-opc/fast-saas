import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import { eq, and } from 'drizzle-orm'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { queueManager } from '~~/server/support/task/queue/queue-manager'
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

  // Only allow retry for failed tasks
  if (task.status !== 'failed') {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      'Only failed tasks can be retried'
    )
  }

  // 重置重试次数，将状态设置为pending
  const [updateResult] = await db
    .update(tasks)
    .set({
      status: 'pending',
      retryCount: 0,
      updatedAt: new Date()
    })
    .where(and(
      eq(tasks.id, taskId),
      eq(tasks.status, 'failed') // Ensure task is still failed
    ))

  if ('affectedRows' in updateResult && updateResult.affectedRows === 0) {
    return createErrorResponse(
      HttpStatus.BAD_REQUEST,
      'Task could not be retried. It may have been modified by another process.'
    )
  }

  // 重新添加到队列
  await queueManager.addTask({
    taskId: taskId,
    userId: task.userId,
    taskType: task.taskType,
    inputData: task.inputData,
    priority: task.priority,
    maxRetries: task.maxRetries+1//这里bullmq机制决定
  })

  return createSuccessResponse(null, 'Task has been retried successfully')
})