import { defineEventHandler, readBody, setResponseHeaders, sendStream } from 'h3'
import { chatService } from '~~/server/services/chat/chat.service'
import { z } from 'zod'
import { ValidateError } from '~~/server/utils/error'
import { logger } from '~~/server/utils/logger'

const RequestSchema = z.object({
  providerId: z.number().int().positive(),
  modelName: z.string().min(1),
  message: z.string().min(1),
  threadId: z.string().optional(), // 可选，后端使用 userId 作为会话 ID
})

// 流式发送消息
export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { providerId, modelName, message } = RequestSchema.parse(body)

    // 获取用户信息
    const user = event.context.user
    if (!user) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: '用户未登录'
      })
    }

    // 设置SSE响应头
    setResponseHeaders(event, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    })

    // 创建流式响应
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // 使用用户 ID 作为会话线程 ID（一个用户只维护一个会话）
          for await (const chunk of chatService.sendMessageStream(
            user.id,
            providerId,
            modelName,
            message
          )) {
            const data = `data: ${JSON.stringify({ content: chunk })}\n\n`
            controller.enqueue(new TextEncoder().encode(data))
          }
          controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'))
          controller.close()
        } catch (error: any) {
          logger.error('流式响应错误:', error)
          const errorData = `data: ${JSON.stringify({ error: error.message })}\n\n`
          controller.enqueue(new TextEncoder().encode(errorData))
          controller.close()
        }
      },
    })

    return sendStream(event, stream)
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return { code: 400, message: '参数验证失败', data: null }
    }
    if (error instanceof ValidateError) {
      return { code: 400, message: error.message, data: null }
    }
    logger.error('发送消息失败:', error)
    return { code: 500, message: error.message || '发送消息失败', data: null }
  }
})
