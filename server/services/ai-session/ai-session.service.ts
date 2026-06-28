/**
 * AI会话服务
 * 处理AI生成会话的业务逻辑
 */

import { createFrom } from '~~/server/utils/object'
import { logger } from '~~/server/utils/logger'
import { aiSessionDao } from './ai-session.dao'
import { paginateQuery } from '~~/server/support/pagination.service'
import type {
  AiSession,
  AiSessionResult
} from '~~/server/database/schema/schema'

import {
  CreateAiSessionRequest,
  AiSessionList,
  SessionTaskUpdateResult,
  AiSessionQueryParams,
  CreateAiSessionResultRequest

} from '~~/shared/types/ai-session'
import { PaginatedResult, PaginationParams } from '~~/shared/types/page'
import db from '~~/server/database/client'

// ==================== 会话管理 ====================

/**
 * 创建新的AI会话
 */
export async function createSession(
  userId: number,
  request: CreateAiSessionRequest, tx: any
): Promise<number> {
  logger.info('Creating AI session', { userId, request })

  // 准备会话数据
  const sessionData = {
    userId,
    title: request.title,
    taskType: request.taskType,
    metadata: request.metadata || {},
    createdAt: new Date(),
    updatedAt: new Date()
  }

  // 通过DAO创建会话

  const session = await aiSessionDao.createSession(sessionData, tx)

  return session

}

export async function createSessionResult(
  request: CreateAiSessionResultRequest,
  tx: any
): Promise<void> {

  // 准备会话结果数据
  const sessionResultData = {
    sessionId: request.sessionId,
    taskId: request.taskId,
    status: request.status,
    resultData: request.resultData || {},
    resultType: request.resultType || 'image',
    createdAt: new Date()
  }

  // 通过DAO创建会话结果
  await aiSessionDao.createSessionResult(sessionResultData, tx)

}

/**
 * 获取用户会话列表（分页）
 */
export async function getUserSessions(
  userId: number,
  params: AiSessionQueryParams
): Promise<PaginatedResult<AiSessionList>> {

  // 创建分页参数
  const paginationParams = new PaginationParams({
    page: params.page,
    size: params.size
  })

  // 使用通用分页查询
  return await paginateQuery(
    paginationParams,
    async (offset: number, limit: number) => {
      // 查询分页数据
      const sessions = await aiSessionDao.getUserSessions(
        userId,
        params
      )

      // 转换数据库类型为业务类型
      return sessions
    },
    async () => {
      // 查询总数
      return await aiSessionDao.getUserSessionsCount(
        userId,
        params.taskType
      )
    }
  )
}

/**
 * 获取会话详情
 */
export async function getSessionById(sessionId: number, userId?: number): Promise<AiSessionResultItem[]> {

  return await aiSessionDao.getSessionResultsById(sessionId, userId)

}



/**
 * 删除会话（级联删除结果）
 */
export async function deleteSession(sessionId: number, userId: number): Promise<void> {
  logger.info('Deleting AI session', { sessionId, userId })

  await aiSessionDao.deleteSession(sessionId, userId)
}



/**
 * 处理任务完成时的会话更新
 */
export async function handleTaskCompletion(updateResult: SessionTaskUpdateResult): Promise<void> {
  await aiSessionDao.updateSessionResult(updateResult)

}

