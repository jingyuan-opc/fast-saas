/**
 * 任务系统类型定义
 */

export enum TaskType {
  // 文本相关任务
  TEXT_GENERATION = 'text_generation',           // 文本生成

  // 图像相关任务
  IMAGE_GENERATION = 'image_generation',         // 图像生成


}

export enum TaskPriority {
  LOW = 1,
  NORMAL = 5,
  HIGH = 8,
  URGENT = 10
}

// 任务配置接口（代码层面使用，不存储在数据库）
export interface TaskConfig {
  maxRetries: number                // 最大重试次数
  defaultPriority: TaskPriority     // 默认优先级
  concurrency: number               // 最大并发数
  enabled: boolean                  // 是否启用
}

export interface LLMTaskInputData {
  prompt: string                    // 提示词
  config: { model: string, [field: string]: any }       // 任务配置参数: 必须模型名称 + 可选其他字段
  metadata?: Record<string, any>    // 任务元数据（可选）
  image?: string|string[]                    // 引用图像（可选）
  sessionId?: number                        // 会话ID（可选）
  fileStoreFolder?: string                  // 文件存储文件夹,不含应用标识部分（可选）
}

// 任务创建请求
export interface CreateTaskRequest {
  taskType: TaskType                // 任务类型
  inputData: LLMTaskInputData    // 输入数据
  priority?: TaskPriority           // 优先级（可选）
  maxRetries?: number               // 最大重试次数（可选）
  resultExpiryHours?: number        // 结果过期时间（小时，可选）
}


// 任务处理结果（处理器内部使用）
export interface TaskResult {
  success: boolean                  // 是否成功
  data?: any                        // 结果数据
  error?: TaskError                 // 错误信息
  progress?: number                 // 进度百分比
  shouldRetry: boolean              // 是否应该重试
}


export interface TaskRequestData {
  userId: number
  taskType: TaskType
  inputData: LLMTaskInputData
  priority: number
  maxRetries: number
}

// 任务队列数据接口
export interface TaskJobData extends TaskRequestData {
  taskId: number

}

// 队列状态信息
export interface QueueStatus {
  name: string                      // 队列名称
  waiting: number                   // 等待中的任务数
  active: number                    // 处理中的任务数
  completed: number                 // 已完成的任务数
  failed: number                    // 失败的任务数
  delayed: number                   // 延迟的任务数
  paused: boolean                   // 是否暂停
}



