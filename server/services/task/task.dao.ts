import { db } from '~~/server/database/client'
import { tasks } from '~~/server/database/schema/schema'
import { eq, and } from 'drizzle-orm'
import { taskLogger as logger } from '@@/server/utils/logger'

export class TaskDao {
    /**
     * 更新任务状态到数据库
     */
     async updateTaskStatus(taskId: number, updates: Partial<any>): Promise<void> {
        try {
            await db.update(tasks)
                .set({
                    ...updates,
                    updatedAt: new Date()
                })
                .where(eq(tasks.id, taskId))
        } catch (error) {
            logger.error(`Failed to update task status: ${taskId}`, error)
            // 不抛出错误，避免影响队列处理
        }
    }

     async getTaskOutputDataById(taskId: number): Promise<any | null> {
        // 检查是否已有原始输出结果，有则直接使用，主要是为了避免大模型调用成功，而后续业务处理发生错误的情况下，可以避免重复调用大模型
        const existingTask = await db
            .select({ outputData: tasks.outputData })
            .from(tasks)
            .where(eq(tasks.id, taskId))
            .limit(1)

        if (existingTask.length > 0 && existingTask[0].outputData) {
            return existingTask[0].outputData
        }
        return null
    }


     async getTaskRetryById(taskId: number): Promise<{retryCount: number,maxRetries: number} | null> {
        // 检查是否已有原输出结果，有则直接使用，主要是为了避免大模型调用成功，而后续业务处理发生错误的情况下，可以避免重复调用大模型
        const existingTask = await db
            .select({ retryCount: tasks.retryCount,maxRetries: tasks.maxRetries })
            .from(tasks)
            .where(eq(tasks.id, taskId))
            .limit(1)

        if (existingTask.length > 0 ) {
            return existingTask[0]
        }
        return null
    }

    /**
     * 根据任务ID获取任务详情
     */
    async getTaskById(taskId: number): Promise<any | null> {
        try {
            const task = await db
                .select()
                .from(tasks)
                .where(eq(tasks.id, taskId))
                .limit(1)

            return task.length > 0 ? task[0] : null
        } catch (error) {
            logger.error(`Failed to get task by ID: ${taskId}`, error)
            return null
        }
    }
}

export const taskDao = new TaskDao()