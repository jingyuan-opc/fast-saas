/**
 * AI会话系统相关类型定义
 * 在前后端之间共享使用
 */

import type { PaginationParams } from './page'
import {TaskStatus} from '~~/shared/types/task'

// ==================== 基础类型 ====================

/** 任务类型枚举 */
export type TaskType = 'image_generation'



// ==================== 数据结构 ====================

/** AI会话基础信息 */
export interface AiSessionList {
  id: number
  title: string
  taskType: TaskType
}

export interface AiSessionResultItem {
  title: string
  status: TaskStatus
  taskId: number
  resultData?: any
  resultType?: string
}

export interface SessionTaskUpdateResult {
  sessionId: number
  status: TaskStatus
  taskId: number
  resultData?: any

}




// ==================== 请求类型 ====================

/** 创建AI会话请求 */
export interface CreateAiSessionRequest {
  title: string
  taskType: TaskType
  metadata?: Record<string, any>
  taskId?: number
}

export interface CreateAiSessionResultRequest {
  status: TaskStatus
  taskId: number
  resultData?: any
  sessionId: number
  resultType?: string
}





// ==================== 查询类型 ====================

/** AI会话查询参数 */
export interface AiSessionQueryParams extends PaginationParams {
  taskType?: TaskType
  userId?: number
  keyword?: string // 搜索标题
}





