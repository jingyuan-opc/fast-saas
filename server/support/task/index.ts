/**
 * 任务系统初始化模块
 * 负责任务队列系统的启动、配置和生命周期管理
 */

import { queueManager } from '~~/server/support/task/queue/queue-manager'
import { registerAllProcessors } from '~~/server/support/task/processors/index'
import { taskService } from '@@/server/services/task/task.service'
import { taskLogger as logger } from '@@/server/utils/logger'



/**
 * 初始化任务系统
 */
export async function initializeTaskSystem(): Promise<void> {
  try {
    logger.info('Initializing task system...')

    // 1. 注册所有任务处理器
    registerAllProcessors()

    // 2. 初始化队列管理器
    await queueManager.initialize()


    logger.info('Task system initialized successfully')

  } catch (error) {
    logger.error('Failed to initialize task system:', error)
    throw error
  }
}

/**
 * 关闭任务系统
 */
export async function shutdownTaskSystem(): Promise<void> {
  try {
    logger.info('Shutting down task system...')

    // 关闭队列管理器
    await queueManager.close()

    logger.info('Task system shutdown completed')

  } catch (error) {
   
  }
}




// 导出主要的任务系统组件
export { taskService } from '@@/server/services/task/task.service'
export { queueManager } from '~~/server/support/task/queue/queue-manager'
export { taskConfigManager } from '~~/server/support/task/configs/task-configs'
export { taskProcessorRegistry } from '~~/server/support/task/processors/base.processor'