import { defineEventHandler, getQuery } from 'h3'
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import type { ApiResponse } from '@@/shared/types/api'
import { createSuccessResponse, createErrorResponse, HttpStatus } from '@@/shared/types/api'

// 获取供应商列表
export default defineEventHandler(async (event): Promise<ApiResponse> => {
  const status = getQuery(event).status as 'active' | 'inactive' | undefined
  const keyword = getQuery(event).keyword as string | undefined

  const providers = await adminAiProviderService.getProviders({ status, keyword })

  return createSuccessResponse(providers)
})
