
export enum TaskStatus {
  PENDING = 'pending',         // 等待处理
  PROCESSING = 'processing',   // 处理中
  COMPLETED = 'completed',     // 已完成
  FAILED = 'failed',          // 处理失败
  CANCELLED = 'cancelled'      // 已取消
}


// 任务错误信息
export interface TaskError {
  code: string                      // 错误代码
  message: string                   // 错误消息
  details?: any                     // 错误详情
  retryable: boolean                // 是否可重试
}


// 任务状态响应（API返回格式）
export class TaskStatusResponse {
  id?: number                        // 任务ID（自增整数）
  status?: TaskStatus                // 当前状态
  retryCount?: number                // 已重试次数
  completedAt?: string              // 完成时间
  
  finallyResult?: any               // 业务处理后的最终结果（完成后才有）
  errorMessage?: TaskError                 // 错误信息（失败时才有）

}
