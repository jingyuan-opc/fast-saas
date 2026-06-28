/**
 * Template Creation Service
 * Handles template-based image generation business logic
 * Clean architecture with proper separation of concerns
 */

import { db } from '@@/server/database/client'
import { eq, and, sql } from 'drizzle-orm'

import { taskService } from '@@/server/services/task/task.service'
import { creditService } from '@@/server/services/billing/credit.service'
import { createSession, createSessionResult } from '@@/server/services/ai-session/ai-session.service'
import { TaskType, TaskPriority } from '~~/server/types/task'

export class TemplateCreationService {
  private static instance: TemplateCreationService

  private constructor() { }

  static getInstance(): TemplateCreationService {
    if (!TemplateCreationService.instance) {
      TemplateCreationService.instance = new TemplateCreationService()
    }
    return TemplateCreationService.instance
  }

  async createImageGenerationTask(
    userId: number,
    prompt: string,
    uploadImgUrls?: string[]
  ): Promise<{ taskId: number; sessionId: number }> {
    // 假设所需积分为5
    const creditsRequired = 5 // 默认值，后续可调整
    return db.transaction(async (trx: any) => {
      // 检查用户是否有足够的积分
      await creditService.consumeCredits(userId, "image_generation", creditsRequired, trx, "image_generation", "demo", `Consumed ${creditsRequired} credits for image_generation-demo`)
      // 创建AI会话，标题根据模板名称和日期生成
      const sessionTitle = `生成图片demo - ${new Date().toLocaleString()}`
      const sessionId = await createSession(userId, {
        title: sessionTitle,
        taskType: 'image_generation'
      }, trx)

      // 创建图像生成类型的(IMAGE_GENERATION)任务，需要将sessionId添加到inputData中
      let taskData = {
        userId,
        taskType: TaskType.IMAGE_GENERATION,
        inputData: {
          prompt: prompt,
          config: {
            model: '',//使用的模型标识，任务处理器中根据模型标识选择不同的模型
            max_images: 2
          },
          image: uploadImgUrls,
          sessionId: sessionId,
          metadata: {//可自定义业务元数据，任务处理器中可以获取到

            credits: creditsRequired
          }
        },
        priority: TaskPriority.NORMAL,
        maxRetries: 2//可自定义任务失败重试的次数
      }
      //保存任务
      const taskId = await taskService.createTask(taskData, trx)
      //创建会话中任务的结果数据，任务队列中的任务处理完后会自动更新状态和结果
      await createSessionResult({
        status: TaskStatus.PENDING,
        taskId: taskId,
        sessionId: sessionId,
        resultType: 'image'
      }, trx)

      // 增加任务到异步任务队列。任务队列在server/support/task/index.ts中的initializeTaskSystem方法中初始化
      // 队列消费者收到任务后，会根据任务类型调用相应类型的任务处理器处理。入口在：server/support/task/queue/queue-manage.ts中的processJob方法
      await taskService.addTaskToQueue(taskId, taskData)
      //返回任务ID和会话id给前端即可
      return { taskId, sessionId: sessionId }
    })

  }

}

export const templateCreationService = TemplateCreationService.getInstance()
