/**
 * 任务服务层
 * 提供任务的创建、查询、管理等业务逻辑
 */

import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import dayjs from 'dayjs'
import { eq, and} from 'drizzle-orm'
import {TaskType,TaskPriority} from '~~/server/types/task'

import {TaskStatus,TaskStatusResponse} from '~~/shared/types/task'

import { taskConfigManager } from '~~/server/support/task/configs/task-configs'
import { queueManager } from '~~/server/support/task/queue/queue-manager'
import { logger } from '@@/server/utils/logger'
import { createFrom } from '~~/server/utils/object'




// 任务服务类
export class TaskService {
  private static instance: TaskService

  private constructor() { }

  static getInstance(): TaskService {
    if (!TaskService.instance) {
      TaskService.instance = new TaskService()
    }
    return TaskService.instance
  }

  async createTaskAndAddToQueue(
    request: TaskRequestData,
  ): Promise<number> {
    const taskId = await this.createTask(request, db)
    await this.addTaskToQueue(taskId, request)
    return taskId
  }

  /**
   * 创建任务
   * 这是业务代码调用的主要方法
   */
  async createTask(
    request: TaskRequestData,
    trx?: any
  ): Promise<number> {

    // 验证请求参数
    if (!request.taskType || !request.inputData) {
      throw new Error('任务类型和输入数据不能为空')
    }

    // 获取配置

    const priority = taskConfigManager.getPriorityValue(request.priority)
    const maxRetries = taskConfigManager.getMaxRetries(request.taskType, request.maxRetries)

    // 创建任务记录（数据库会自动生成自增ID）
    const result = await trx.insert(tasks).values({
      userId: request.userId,
      taskType: request.taskType,
      status: TaskStatus.PENDING,
      inputData: request.inputData,
      priority: priority || TaskPriority.NORMAL,
      maxRetries: maxRetries || 1,
      createdAt: new Date(),
      expiresAt: dayjs().add(1, 'day').toDate()
    })

    // 获取插入的任务ID
    const taskId = result[0].insertId

    //logger.info(`Created task: ${taskId} (${request.taskType}) for user: ${request.userId}`)
    return taskId


  }

  async addTaskToQueue(taskId: number, request: TaskRequestData) {
    request.maxRetries = request.maxRetries + 1
    // 添加到队列
    await queueManager.addTask({ taskId, ...request })
  }
  /**
   * 获取任务状态（包含结果）
   */
  async getTaskStatus(taskId: number, userId?: number): Promise<TaskStatusResponse> {

    let whereConditions = [eq(tasks.id, taskId)]

    // 如果提供了userId，确保只能查询自己的任务
    if (userId !== undefined) {
      whereConditions.push(eq(tasks.userId, userId))
    }

    const taskRecord = await db
      .select({ id: tasks.id, status: tasks.status, finallyResult: tasks.finallyResult, retryCount: tasks.retryCount, errorMessage: tasks.errorMessage, completedAt: tasks.completedAt, maxRetries: tasks.maxRetries })
      .from(tasks)
      .where(and(...whereConditions))
      .limit(1)


    if (!taskRecord) {
      throw new Error('找不到任务信息')
    }


    // 直接从数据库模型转换为响应格式
    return createFrom(TaskStatusResponse, taskRecord[0])

  }



  /**
   * 取消任务
   */
  async cancelTask(taskId: number, userId: number): Promise<boolean> {
    try {
      // 先检查任务是否存在以及权限
      let whereConditions = [eq(tasks.id, taskId)]
      whereConditions.push(eq(tasks.userId, userId))


      const taskRecords = await db
        .select()
        .from(tasks)
        .where(and(...whereConditions))
        .limit(1)

      if (!taskRecords.length) {
        return false
      }

      const task = taskRecords[0]

      if (task.status != TaskStatus.PENDING) {
        throw new Error('任务已经处理中，不能取消')
      }

      // 尝试取消队列中的任务
      const cancelledFromQueue = await queueManager.cancelTask(taskId, task.taskType as TaskType)

      if (cancelledFromQueue) {
        // logger.info(`Cancelled task: ${taskId}`)
        return true
      }

      throw new Error('任务已经处理中不能取消')

    } catch (error) {
      logger.error(`Failed to cancel task: ${taskId}`, error)
      throw error
    }
  }

  /**
   * 重新执行失败的任务
   */
  async retryTask(taskId: number, userId?: number) {

    // 检查任务是否存在以及权限
    let whereConditions = [
      eq(tasks.id, taskId),
      eq(tasks.status, TaskStatus.FAILED)
    ]

    if (userId !== undefined) {
      whereConditions.push(eq(tasks.userId, userId))
    }

    const taskRecords = await db
      .select()
      .from(tasks)
      .where(and(...whereConditions))
      .limit(1)

    if (!taskRecords.length) {
      throw new Error('任务不存在')
    }

    const task = taskRecords[0]

    // 检查是否可以重试
    if (task.retryCount >= task.maxRetries) {
      throw new Error('已超过最大重试次数')
    }

    // 更新任务状态
    await db
      .update(tasks)
      .set({
        status: TaskStatus.PENDING,
        retryCount: task.retryCount + 1,
        errorMessage: null,
        startedAt: null,
        completedAt: null,
        updatedAt: new Date()
      })
      .where(eq(tasks.id, taskId))

    // 重新添加到队列
    await queueManager.addTask({
      taskId: taskId,
      userId: task.userId,
      taskType: task.taskType as TaskType,
      inputData: task.inputData,
      priority: task.priority,
      maxRetries: task.maxRetries
    })

  }


}

// 导出单例实例
export const taskService = TaskService.getInstance()