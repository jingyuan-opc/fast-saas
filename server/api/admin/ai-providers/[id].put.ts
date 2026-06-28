import { defineEventHandler, getRouterParam, readBody } from 'h3'
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'
import { ValidateError } from '~~/server/utils/error'
import { logger } from '~~/server/utils/logger'
import { z } from 'zod'
import { UpdateAiProviderRequest } from '@@/shared/types/ai-provider'

const UpdateSchema = z.object({
  displayName: z.string().min(1).optional(),
  baseUrl: z.string().optional(),
  apiKey: z.string().optional(),
  extraConfig: z.record(z.any()).optional(),
  models: z.array(z.string()).optional(),
  sortOrder: z.number().optional(),
})

// 更新供应商
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  try {
    const id = parseInt(getRouterParam(event, 'id') || '')

    if (!id || isNaN(id)) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '无效的供应商ID')
    }

    const body = await readBody(event)
    const data = UpdateSchema.parse(body) as UpdateAiProviderRequest

    await adminAiProviderService.updateProvider(id, data)

    return createSuccessResponse(null, '更新供应商成功')
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, '参数验证失败')
    }
    if (error instanceof ValidateError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, error.message)
    }
    logger.error('更新供应商失败:', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      error.message || '更新供应商失败'
    )
  }
})
