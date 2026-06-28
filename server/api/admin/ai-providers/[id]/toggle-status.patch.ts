/**
 * 切换AI供应商状态
 */
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import { logger } from '~~/server/utils/logger'
import { ValidateError } from '~~/server/utils/error'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '~~/shared/types/api'
import { z } from 'zod'

// 请求参数验证
const toggleStatusSchema = z.object({
  status: z.enum(['active', 'inactive'])
})

export default defineEventHandler(async (event) => {
  try {
    // 获取路径参数
    const id = parseInt(getRouterParam(event, 'id') as string)

    if (isNaN(id)) {
      throw new ValidateError('无效的供应商ID')
    }

    // 获取并验证请求体
    const body = await readBody(event)
    const validatedData = toggleStatusSchema.parse(body)

    // 调用服务层切换状态
    await adminAiProviderService.toggleProviderStatus(id, validatedData.status)

    logger.info(`切换AI供应商状态成功, ID: ${id}, 新状态: ${validatedData.status}`)

    return createSuccessResponse(null, '状态更新成功')

  } catch (error: any) {
    if (error instanceof ValidateError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, error.message)
    }
    if (error instanceof z.ZodError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '参数验证失败')
    }
    logger.error('切换AI供应商状态失败:', error)
    return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, ErrorMessages.INTERNAL_ERROR)
  }
})
