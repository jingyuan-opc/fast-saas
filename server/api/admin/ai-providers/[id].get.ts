import { defineEventHandler, getRouterParam } from 'h3'
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'

// 获取单个供应商
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  const id = parseInt(getRouterParam(event, 'id') || '')

  if (!id || isNaN(id)) {
    return createErrorResponse(HttpStatus.BAD_REQUEST, '无效的供应商ID')
  }

  const provider = await adminAiProviderService.getProviderById(id)

  if (!provider) {
    return createErrorResponse(HttpStatus.NOT_FOUND, '供应商不存在')
  }

  return createSuccessResponse(provider)
})
