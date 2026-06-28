/**
 * 任务处理器注册中心
 * 自动注册所有可用的任务处理器
 */

import { BaseTaskProcessor, taskProcessorRegistry } from '~~/server/support/task/processors/base.processor'
import { TextGenerationProcessor } from '~~/server/support/task/processors/text-generation.processor'
import { ImageGenerationProcessor } from '~~/server/support/task/processors/image-generation.processor'
import { TaskType } from '~~/server/types/task'
import { taskLogger as logger } from '@@/server/utils/logger'



// 维护所有任务类型对应的处理器类
const processors = new Map<TaskType, BaseTaskProcessor>()
processors.set(TaskType.TEXT_GENERATION, new TextGenerationProcessor())
processors.set(TaskType.IMAGE_GENERATION, new ImageGenerationProcessor())

/**
 * 注册所有任务处理器
 */
export function registerAllProcessors(): void {
  logger.info('Registering task processors...')

  let registeredCount = 0

  for (const [taskType, processor] of processors) {
    try {

      // 注册处理器
      taskProcessorRegistry.register(
        taskType,
        processor
      )

      registeredCount++
      logger.info(`Registered task processor for type: ${taskType}`)

    } catch (error: any) {
      logger.error(`Failed to register processor ${taskType}:`, error)
    }
  }

  logger.info(`Processor registration completed. Registered ${registeredCount} processors.`)

}

