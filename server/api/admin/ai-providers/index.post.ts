import { defineEventHandler, readBody } from 'h3'
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { ValidateError } from '~~/server/utils/error'
import { logger } from '~~/server/utils/logger'
import { z } from 'zod'
import { CreateAiProviderRequest } from '@@/shared/types/ai-provider'

const CreateSchema = z.object({
  provider: z.string().min(1, '供应商标识不能为空'),
  displayName: z.string().min(1),
  baseUrl: z.string().optional(),
  apiKey: z.string().optional(),
  extraConfig: z.record(z.any()).optional(),
  models: z.array(z.string()).optional(),
  sortOrder: z.number().optional(),
})

// 创建供应商
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    const body = await readBody(event)
    const data = CreateSchema.parse(body) as CreateAiProviderRequest

    await adminAiProviderService.createProvider(data)

    return createSuccessResponse(null, '创建供应商成功')
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '参数验证失败')
    }
    if (error instanceof ValidateError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, error.message)
    }
    logger.error('创建供应商失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '创建供应商失败'
    )
  }
})
