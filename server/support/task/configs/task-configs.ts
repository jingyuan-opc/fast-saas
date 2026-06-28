/**
 * 任务配置管理
 * 统一管理各种任务类型的配置参数
 */

import { TaskType, TaskPriority, TaskConfig } from '~~/server/types/task'

// 默认任务配置
const DEFAULT_TASK_CONFIG: Omit<TaskConfig, 'concurrency' | 'enabled'> = {
  maxRetries: 1,
  defaultPriority: TaskPriority.NORMAL
}

// 任务类型配置映射
export const TASK_CONFIGS: Record<TaskType, TaskConfig> = {
  // 文本相关任务配置
  [TaskType.TEXT_GENERATION]: {
    ...DEFAULT_TASK_CONFIG,
    concurrency: 20, // 最多同时处理10个文本生成任务
    enabled: false//该任务类型是否启用
  },

  
  // 图像相关任务配置
  [TaskType.IMAGE_GENERATION]: {
    ...DEFAULT_TASK_CONFIG,
    maxRetries: 2,
    defaultPriority: TaskPriority.NORMAL,
    concurrency: 10, // 图像生成比较消耗资源，限制并发
    enabled: true
  }

  
}


// 配置管理类
export class TaskConfigManager {
  private static instance: TaskConfigManager

  private constructor() {}

  static getInstance(): TaskConfigManager {
    if (!TaskConfigManager.instance) {
      TaskConfigManager.instance = new TaskConfigManager()
    }
    return TaskConfigManager.instance
  }

  /**
   * 获取任务类型的配置
   */
  getTaskConfig(taskType: TaskType): TaskConfig {
    return TASK_CONFIGS[taskType]
  }



  /**
   * 检查任务类型是否启用
   */
  isTaskTypeEnabled(taskType: TaskType): boolean {
    const config = this.getTaskConfig(taskType)
    return config.enabled
  }

  /**
   * 获取所有启用的任务类型
   */
  getEnabledTaskTypes(): TaskType[] {
    return Object.entries(TASK_CONFIGS)
      .filter(([_, config]) => config.enabled)
      .map(([taskType]) => taskType as TaskType)
  }



  /**
   * 获取任务优先级数值
   */
  getPriorityValue(priority?: TaskPriority): number {
    return priority || TaskPriority.NORMAL
  }

  /**
   * 获取最大重试次数
   */
  getMaxRetries(taskType: TaskType, customMaxRetries?: number): number {
    const config = this.getTaskConfig(taskType)
    return customMaxRetries !== undefined ? customMaxRetries : config.maxRetries
  }



  /**
   * 获取默认优先级
   */
  getDefaultPriority(taskType: TaskType): TaskPriority {
    const config = this.getTaskConfig(taskType)
    return config.defaultPriority
  }

  /**
   * 获取并发数
   */
  getConcurrency(taskType: TaskType): number {
    const config = this.getTaskConfig(taskType)
    return config.concurrency
  }

  /**
   * 动态更新任务配置（运行时）
   */
  updateTaskConfig(taskType: TaskType, updates: Partial<TaskConfig>): void {
    if (TASK_CONFIGS[taskType]) {
      Object.assign(TASK_CONFIGS[taskType], updates)
    }
  }

  /**
   * 获取所有任务配置（用于管理界面）
   */
  getAllTaskConfigs(): Record<TaskType, TaskConfig> {
    return { ...TASK_CONFIGS }
  }
}

// 导出单例实例
export const taskConfigManager = TaskConfigManager.getInstance()