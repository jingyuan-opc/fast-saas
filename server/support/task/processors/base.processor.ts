/**
 * 基础任务处理器抽象类
 * 定义任务处理器的标准接口和通用功能
 */

import { TaskType, TaskResult, TaskJobData } from '~~/server/types/task'
import {TaskStatus} from '~~/shared/types/task'

import { SessionTaskUpdateResult } from '@@/shared/types/ai-session'
import { taskDao } from '@@/server/services/task/task.dao'
import { ValidateError, TaskCannotRetryableError } from '~~/server/utils/error'
import { tasks } from '~~/server/database/schema/schema'
import { sql} from 'drizzle-orm'
import { handleTaskCompletion } from '~~/server/services/ai-session/ai-session.service'
import { logger } from '~~/server/utils/logger'

// 任务处理器基类
export abstract class BaseTaskProcessor {

  // 公共的process方法，包含outputData检查逻辑
  async process(job: TaskJobData): Promise<TaskResult> {
    const { taskId } = job
    let result: TaskResult
    try {

      // 更新任务状态为处理中
      await taskDao.updateTaskStatus(taskId, {
        status: TaskStatus.PROCESSING,
        startedAt: new Date()
      })

      await this.validate(job.inputData)

      // 检查是否已有原始输出结果，有则直接使用，主要是为了避免大模型调用成功，而后续业务处理发生错误的情况下，可以避免重复调用大模型
      const outputData = await taskDao.getTaskOutputDataById(taskId)

      if (outputData) {
        logger.info(`Task ${taskId} already has LLM output, reusing for business processing`)
        // 调用业务处理方法，传入已有的输出
        result = await this.processWithExistingOutput(job, outputData)
      } else {
        // 没有原始输出，调用完整处理流程
        result = await this.processNew(job)
      }

    } catch (error: any) {
      result = this.handleException(error, `BaseTaskProcessor.process`)
    }
    if (result.success) {
      // 任务成功
      await taskDao.updateTaskStatus(taskId, {
        status: TaskStatus.COMPLETED,
        finallyResult: result.data,
        completedAt: new Date()
      })

      // 添加结果到AI会话（如果配置了会话）
      await this.addResultToSession({
        sessionId: job.inputData.sessionId || 0,
        taskId,
        status: TaskStatus.COMPLETED,
        resultData: result.data
      })
    } else {
      if (!result.shouldRetry) {
        // 任务失败且不可重试
        await taskDao.updateTaskStatus(taskId, {
          status: TaskStatus.FAILED,
          errorMessage: result.error,
          updatedAt: new Date()
        })

        // 添加失败结果到AI会话（如果配置了会话）
        if (job.inputData.sessionId) {
          await this.addResultToSession({
            sessionId: job.inputData.sessionId || 0,
            taskId,
            status: TaskStatus.FAILED,
            resultData: result.error?.message
          })
        }
      } else {
        // 任务失败且可重试
        const retryInfo = await taskDao.getTaskRetryById(taskId)
        console.log('retryInfo', retryInfo)
        if (!retryInfo || retryInfo.retryCount >= retryInfo.maxRetries) {
          // 任务失败且不可重试
          await taskDao.updateTaskStatus(taskId, {
            status: TaskStatus.FAILED,
            errorMessage: result.error,
            updatedAt: new Date()
          })

          // 添加失败结果到AI会话（如果配置了会话）
          if (job.inputData.sessionId) {
            await this.addResultToSession({
              sessionId: job.inputData.sessionId || 0,
              taskId,
              status: TaskStatus.FAILED,
              resultData: result.error?.message
            })
          }
          result.shouldRetry = false
        } else {
          await taskDao.updateTaskStatus(taskId, {
            retryCount: sql`${tasks.retryCount} + 1`,
            updatedAt: new Date()
          })
        }
      }
    }
    return result
  }

  // 抽象方法，子类必须实现 - 新任务处理
  abstract processNew(job: TaskJobData): Promise<TaskResult>

  // 抽象方法，子类必须实现 - 基于现有LLM输出的业务处理
  abstract processWithExistingOutput(job: TaskJobData, existingOutput: any): Promise<TaskResult>

  async saveOutputData(taskId: number, outputData: any): Promise<void> {
    await taskDao.updateTaskStatus(taskId, { outputData })
  }
  // 可选方法，子类可以重写
  async validate(input: any): Promise<void> {
    this.basicValidate(input)
  }

  async onCancel(taskId: number): Promise<void> {
    //logger.info(`Task cancelled: ${taskId}`)
  }

  async onProgress(taskId: number, progress: number): Promise<void> {
    //logger.info(`Task progress: ${taskId} - ${progress}%`)
  }

  // 通用验证方法
  protected basicValidate(input: any): void {
    if (input === null || input === undefined || typeof input !== 'object') {
      throw new ValidateError('输入参数必须是一个非空对象')
    }
  }

  // 创建成功结果
  protected createSuccessResult(data?: any, progress = 100): TaskResult {
    return {
      success: true,
      data,
      progress,
      shouldRetry: false
    }
  }

  // 创建错误结果
  protected createErrorResult(
    code: string,
    message: string,
    details?: any,
    retryable = false
  ): TaskResult {
    const error: TaskError = {
      code,
      message,
      details,
      retryable
    }

    return {
      success: false,
      error,
      shouldRetry: retryable
    }
  }

  // 创建进度结果
  protected createProgressResult(progress: number, estimatedCompletion?: Date): TaskResult {
    return {
      success: false, // 进度更新不算最终完成
      progress,
      shouldRetry: false
    }
  }

  // 工具方法：检查输入参数
  protected requireFields(input: any, requiredFields: string[]): { valid: boolean; missing: string[] } {
    const missing: string[] = []

    for (const field of requiredFields) {
      if (!(field in input) || input[field] === null || input[field] === undefined) {
        missing.push(field)
      }
    }

    return {
      valid: missing.length === 0,
      missing
    }
  }

  // 工具方法：处理异常
  public handleException(error: any, context: string): TaskResult {

    logger.error(`Exception in ${context},error.name:${error.name}:`, error)
    // 参数验证错误 - 不可重试
    if (error instanceof ValidateError) {
      return this.createErrorResult(
        'VALIDATION_ERROR',
        '输入参数错误',
        { originalError: error.message },
        false
      )
    }
    if (error instanceof TaskCannotRetryableError) {
      return this.createErrorResult(
        'cannot retry',
        error.message,
        { originalError: error.message },
        false
      )
    }

    // 其他未知错误 - 可重试
    return this.createErrorResult(
      'UNKNOWN_ERROR',
      error.message || '未知错误，请稍后重试',
      '',
      true
    )
  }

  // 工具方法：延迟执行
  protected async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 添加任务结果到AI会话
   */
  protected async addResultToSession(result: SessionTaskUpdateResult): Promise<void> {
    const taskId = result.taskId
    try {

      // 处理会话
      await handleTaskCompletion(result)

    } catch (error: any) {
      // 会话管理失败不应该影响任务的成功状态，只记录日志
      logger.error(`Failed to add task ${taskId} result to session:`, {
        error: error.message,
        taskId
      })
    }
  }

  // 工具方法：超时控制
  protected async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    timeoutError?: Error
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(timeoutError || new Error(`Operation timed out after ${timeoutMs}ms`))
      }, timeoutMs)
    })

    return Promise.race([promise, timeoutPromise])
  }

  // 工具方法：重试机制（内置重试，与队列重试区分）
  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delayMs: number = 1000,
    backoffMultiplier: number = 2
  ): Promise<T> {
    let lastError: Error

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation()
      } catch (error: any) {
        lastError = error

        // 如果是最后一次尝试，直接抛出错误
        if (attempt === maxRetries) {
          throw error
        }

        // 某些错误不应该重试
        if (error.status === 400 || error.status === 401 || error.status === 403) {
          throw error
        }

        // 计算延迟时间（指数退避）
        const delay = delayMs * Math.pow(backoffMultiplier, attempt)
        logger.warn(`Attempt ${attempt + 1} failed, retrying in ${delay}ms:`, error.message)
        await this.delay(delay)
      }
    }

    throw lastError!
  }

}


// 处理器注册表
export class TaskProcessorRegistry {
  private static instance: TaskProcessorRegistry
  private processors = new Map<TaskType, BaseTaskProcessor>()


  private constructor() { }

  static getInstance(): TaskProcessorRegistry {
    if (!TaskProcessorRegistry.instance) {
      TaskProcessorRegistry.instance = new TaskProcessorRegistry()
    }
    return TaskProcessorRegistry.instance
  }

  /**
   * 注册处理器
   */
  register(taskType: TaskType, processor: BaseTaskProcessor): void {
    this.processors.set(taskType, processor)
  }




  /**
   * 获取任务类型对应的处理器
   */
  getProcessorForTaskType(taskType: TaskType): BaseTaskProcessor | null {
    const processor = this.processors.get(taskType)
    return processor || null
  }

}

// 导出单例实例
export const taskProcessorRegistry = TaskProcessorRegistry.getInstance()