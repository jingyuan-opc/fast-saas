/**
 * AI会话数据访问层
 * 负责与数据库交互，执行CRUD操作
 */

import { eq, and, desc, count, max, asc } from 'drizzle-orm'
import { db } from '~~/server/database/client'
import { logger } from '~~/server/utils/logger'
import {
  aiSessions,
  aiSessionResults,
  type AiSession,
  type NewAiSession,
  type NewAiSessionResult
} from '~~/server/database/schema/schema'
import { AiSessionList, AiSessionResultItem, SessionTaskUpdateResult } from '@@/shared/types/ai-session'
import { AiSessionQueryParams } from '@@/shared/types/ai-session'

export class AiSessionDao {
  /**
   * 创建AI会话
   */
  async createSession(sessionData: NewAiSession, tx: any): Promise<number> {

    const result = await tx.insert(aiSessions).values(sessionData)

    return result[0].insertId
  }

  async createSessionResult(sessionResultData: NewAiSessionResult, tx: any): Promise<void> {

    await tx.insert(aiSessionResults).values(sessionResultData)

  }

  /**
   * 根据ID获取会话
   */
  async getSessionResultsById(sessionId: number, userId?: number): Promise<AiSessionResultItem[]> {

    const conditions = [eq(aiSessions.id, sessionId)]
    if (userId) {
      conditions.push(eq(aiSessions.userId, userId))
    }

    const whereClause = userId ? and(...conditions) : conditions[0]

    const session = await db
      .select({ title: aiSessions.title, status: aiSessionResults.status, taskId: aiSessionResults.taskId,resultType:aiSessionResults.resultType, resultData: aiSessionResults.resultData })
      .from(aiSessions) .where(whereClause)
      .leftJoin(aiSessionResults, eq(aiSessionResults.sessionId, aiSessions.id))
      .orderBy(asc(aiSessionResults.id))
    return session
  }

  /**
   * 获取用户会话列表（分页）
   */
  async getUserSessions(
    userId: number,
    params: AiSessionQueryParams
  ): Promise<AiSessionList[]> {

    const conditions = [eq(aiSessions.userId, userId)]

    // 添加类型过滤
    if (params.taskType) {
      conditions.push(eq(aiSessions.taskType, params.taskType))
    }

    const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0]

    const paginatedResult = await db
      .select({
        id: aiSessions.id,
        title: aiSessions.title,
        taskType: aiSessions.taskType

      })
      .from(aiSessions)
      .where(whereClause)
      .orderBy(desc(aiSessions.id))
      .limit(params.size)
      .offset((params.page - 1) * params.size)
      //console.log('pr:',paginatedResult)
    return paginatedResult
  }
  /**
   * 获取用户会话总数
   */
  async getUserSessionsCount(
    userId: number,
    taskType?: string
  ): Promise<number> {
    const conditions = [eq(aiSessions.userId, userId)]

    // 添加类型过滤
    if (taskType) {
      conditions.push(eq(aiSessions.taskType, taskType))
    }

    const whereClause = conditions.length > 1 ? and(...conditions) : conditions[0]

    const [{ total }] = await db
      .select({ total: count() })
      .from(aiSessions)
      .where(whereClause)

    return total
  }


  /**
   * 删除会话（级联删除结果）
   */
  async deleteSession(sessionId: number, userId: number): Promise<void> {

    await db.transaction(async (tx:any) => {
      // 先删除会话结果
      await tx
        .delete(aiSessionResults)
        .where(eq(aiSessionResults.sessionId, sessionId))

      // 再删除会话
      const result = await tx
        .delete(aiSessions)
        .where(and(
          eq(aiSessions.id, sessionId),
          eq(aiSessions.userId, userId)
        ))

      if (!result) {
        throw new Error('Session not found or delete failed')
      }
    })


  }

  /**
   * 添加会话结果
   */
  async updateSessionResult(resultData: SessionTaskUpdateResult): Promise<void> {
    await db
      .update(aiSessionResults)
      .set({ status: resultData.status, resultData: resultData.resultData })
      .where(and(
        eq(aiSessionResults.sessionId, resultData.sessionId),
        eq(aiSessionResults.taskId, resultData.taskId)
      ))
  }


}

export const aiSessionDao = new AiSessionDao()