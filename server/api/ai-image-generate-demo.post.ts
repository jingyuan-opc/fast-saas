/**
 * 基于模板生成图片API
 * POST /api/template-creation/gen
 */

import { z } from 'zod'

import { templateCreationService } from '@@/server/services/image-generate-demo'


import { createSuccessResponse, createErrorResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'


// 请求体验证
const requestSchema = z.object({
  prompt: z.string().min(1, 'prompt不能为空'),
  imageUrls: z.array(z.string()).optional()
})

export default defineEventHandler(async (event) => {
  try {
    const userId = event.context.user?.id as number
    if (!userId) {
      return createErrorResponse(401, '请先登录')
    }

    const body = await readBody(event)
    const validatedData = requestSchema.parse(body)

    // 创建任务
    const { taskId, sessionId } = await templateCreationService.createImageGenerationTask(
      userId,
      validatedData.prompt,
      validatedData.imageUrls
    )

    // logger.info('基于模板的图像生成任务创建成功', { taskId, sessionId, userId, templateId: validatedData.templateId })

    return createSuccessResponse({
      taskId,
      sessionId
    }, '')

  } catch (error: any) {
    logger.error('基于模板的图像生成任务创建失败', error)

    if (error.name === 'ZodError') {
      return createErrorResponse(400, '请求参数错误')
    }

    return createErrorResponse(500, error.message || '基于模板的图像生成服务暂时不可用')
  }
})