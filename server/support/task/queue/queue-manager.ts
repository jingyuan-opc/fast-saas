/**
 * BullMQ 队列管理器
 * 负责任务的创建、调度和监控
 */

import { Queue, Worker, Job, QueueEvents } from 'bullmq'
import { Redis } from 'ioredis'
import { TaskType, QueueStatus, TaskJobData } from '~~/server/types/task'
import {TaskStatus} from '~~/shared/types/task'
import { taskConfigManager } from '~~/server/support/task/configs/task-configs'
import { taskProcessorRegistry } from '~~/server/support/task/processors/base.processor'
import { taskLogger as logger } from '@@/server/utils/logger'
import { taskDao } from '@@/server/services/task/task.dao'

import { createRedisClient } from '~~/server/support/redis.service'

const { appIdentity } = useRuntimeConfig().public

// 队列管理器类
export class QueueManager {
  private static instance: QueueManager
  private redisConnection: Redis | null = null
  private queues = new Map<string, Queue>()
  private workers = new Map<string, Worker>()
  private queueEvents = new Map<string, QueueEvents>()
  private isInitialized = false

  private constructor() {
    this.redisConnection = createRedisClient(null)

  }

  static getInstance(): QueueManager {
    if (!QueueManager.instance) {
      QueueManager.instance = new QueueManager()
    }
    return QueueManager.instance
  }

  getQueueName(taskType: TaskType): string {
    return `${appIdentity}-tasks-${taskType}`
  }

  /**
   * 初始化队列系统
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return
    }

    try {
      logger.info('Initializing queue manager...')

      // 获取所有启用的任务类型
      const enabledTaskTypes = taskConfigManager.getEnabledTaskTypes()

      // 为每个任务类型创建队列和工作进程
      for (const taskType of enabledTaskTypes) {
        await this.createQueueForTaskType(taskType)
      }

      this.isInitialized = true
      logger.info(`Queue manager initialized with ${enabledTaskTypes.length} task types`)

    } catch (error) {
      logger.error('Failed to initialize queue manager:', error)
      throw error
    }
  }

  /**
   * 为特定任务类型创建队列
   */
  private async createQueueForTaskType(taskType: TaskType): Promise<void> {
    try {
      const queueName = this.getQueueName(taskType)
      const config = taskConfigManager.getTaskConfig(taskType)

      // 创建队列
      const queue = new Queue(queueName, {
        connection: this.redisConnection!,
        defaultJobOptions: {
          removeOnComplete: true,
          removeOnFail: 50,      // 保留最近50个失败的任务
          //最大重试次数
          attempts: config.maxRetries + 1,
          // 重试延迟时间（毫秒）
          backoff: {
            type: 'fixed',
            delay: 1000
          }
        }
      })

      // // 创建队列事件监听器
      // const queueEvents = new QueueEvents(queueName, {
      //   connection: this.redisConnection
      // })

      // // 设置事件监听
      // this.setupQueueEvents(queueName, queueEvents)

      // 创建工作进程
      const worker = new Worker(
        queueName,
        (job: Job<TaskJobData>) => this.processJob(job),
        {
          connection: this.redisConnection!,
          concurrency: config.concurrency
        }
      )

      // 设置工作进程事件
      //this.setupWorkerEvents(taskType, worker)

      this.queues.set(queueName, queue)
      this.workers.set(queueName, worker)
      // this.queueEvents.set(queueName, queueEvents)

      logger.info(`Created queue and worker for task type: ${taskType}`)

    } catch (error) {
      logger.error(`Failed to create queue for task type ${taskType}:`, error)
      throw error
    }
  }

  /**
   * 处理任务
   */
  private async processJob(job: Job<TaskJobData>): Promise<void> {
    const { taskId, taskType } = job.data

    logger.info(`Processing job: ${taskId} ${taskType}, attemptsMade: ${job.attemptsMade}, maxAttempts: ${job.opts.attempts!}`)

    // 获取任务处理器
    const processor = taskProcessorRegistry.getProcessorForTaskType(taskType)
    if (!processor) {
      logger.warn(`No processor found for task type: ${taskType}`)
      return
    }
    // 处理任务
    const result = await processor.process(job.data)
    logger.info(`Task ${taskId} processed`)
    // 处理结果
    if (!result.success) {
      // 任务失败
      const shouldRetry = result.shouldRetry
      if (shouldRetry) {
        // 将重试交给BullMQ处理
        logger.info(`Task ${taskId} will be retry`)
        throw new Error(result.error?.message || 'Task processing failed')
      }
    }
  }

  /**
   * 添加任务到队列
   */
  async addTask(data: TaskJobData): Promise<Job<TaskJobData>> {
    const queueName = this.getQueueName(data.taskType)
    const queue = this.queues.get(queueName)

    if (!queue) {
      throw new Error(`Queue not found for task type: ${data.taskType}`)
    }

    try {
      const job = await queue.add(
        data.taskType,
        data,
        {
          priority: data.priority,
          attempts: data.maxRetries

        }
      )
      return job

    } catch (error) {
      logger.error(`Failed to add job to queue:`, error)
      throw error
    }
  }

  /**
   * 取消任务
   */
  async cancelTask(taskId: number,taskType: TaskType): Promise<boolean> {
    try {

      const queueName = this.getQueueName(taskType)
      const queue = this.queues.get(queueName)

      if (queue) {
        // 获取并移除等待中的任务
        const waitingJobs = await queue.getWaiting()
        const jobToRemove = waitingJobs.find(job => job.data.taskId === taskId)

        if (jobToRemove) {
          await jobToRemove.remove()
          await taskDao.updateTaskStatus(taskId, {
            status: TaskStatus.CANCELLED,
            updatedAt: new Date()
          })
          //logger.info(`Cancelled task: ${taskId}`)
          return true
        }
      }


      return false

    } catch (error) {
      logger.error(`Failed to cancel task: ${taskId}`, error)
      return false
    }
  }

  /**
   * 获取队列状态
   */
  async getQueueStatus(taskType?: TaskType): Promise<QueueStatus[]> {
    const queueStatuses: QueueStatus[] = []

    if (taskType) {
      // 获取特定任务类型的队列状态
      const queueName = this.getQueueName(taskType)
      const queue = this.queues.get(queueName)

      if (queue) {
        const counts = await queue.getJobCounts()
        const isPaused = await queue.isPaused()

        queueStatuses.push({
          name: queueName,
          waiting: counts.waiting || 0,
          active: counts.active || 0,
          completed: counts.completed || 0,
          failed: counts.failed || 0,
          delayed: counts.delayed || 0,
          paused: isPaused
        })
      }
    } else {
      // 获取所有队列状态
      for (const [queueName, queue] of this.queues.entries()) {
        const counts = await queue.getJobCounts()
        const isPaused = await queue.isPaused()

        queueStatuses.push({
          name: queueName,
          waiting: counts.waiting || 0,
          active: counts.active || 0,
          completed: counts.completed || 0,
          failed: counts.failed || 0,
          delayed: counts.delayed || 0,
          paused: isPaused
        })
      }
    }

    return queueStatuses
  }




  /**
   * 关闭队列系统
   */
  async close(): Promise<void> {
    if (!this.isInitialized) {
      return
    }

    logger.info('Closing queue manager...')

    // 关闭所有工作进程
    for (const [queueName, worker] of this.workers.entries()) {
      await worker.close()
      logger.debug(`Closed worker: ${queueName}`)
    }

    // 关闭所有队列事件
    for (const [queueName, queueEvents] of this.queueEvents.entries()) {
      await queueEvents.close()
      logger.debug(`Closed queue events: ${queueName}`)
    }

    // 关闭所有队列
    for (const [queueName, queue] of this.queues.entries()) {
      await queue.close()
      logger.debug(`Closed queue: ${queueName}`)
    }


    this.workers.clear()
    this.queueEvents.clear()
    this.queues.clear()
    this.isInitialized = false
    // 关闭Redis连接
    await this.redisConnection?.quit()

    // logger.info('Queue manager closed')
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; details: any }> {
    try {
      const queueStatuses = await this.getQueueStatus()
      const activeWorkers = this.workers.size
      const activeQueues = this.queues.size

      // 检查Redis连接
      await this.redisConnection?.ping()

      return {
        status: 'healthy',
        details: {
          activeQueues,
          activeWorkers,
          queueStatuses,
          redisConnected: true
        }
      }

    } catch (error: any) {
      logger.error('Queue manager health check failed:', error)
      return {
        status: 'unhealthy',
        details: {
          error: error.message || '',
          activeQueues: this.queues.size,
          activeWorkers: this.workers.size,
          redisConnected: false
        }
      }
    }
  }
}

// 导出单例实例
export const queueManager = QueueManager.getInstance()