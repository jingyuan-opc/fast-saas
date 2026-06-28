/**
 * 删除AI供应商配置
 */
import { adminAiProviderService } from '~~/server/services/admin/ai-provider.service'
import { logger } from '~~/server/utils/logger'
import { ValidateError } from '~~/server/utils/error'
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '~~/shared/types/api'

export default defineEventHandler(async (event) => {
  try {
    // 获取路径参数
    const id = parseInt(getRouterParam(event, 'id') as string)

    if (isNaN(id)) {
      throw new ValidateError('无效的供应商ID')
    }

    // 调用服务层删除供应商
    await adminAiProviderService.deleteProvider(id)

    logger.info(`删除AI供应商配置成功, ID: ${id}`)

    return createSuccessResponse(null, '删除成功')

  } catch (error: any) {
    if (error instanceof ValidateError) {
      return createErrorResponse(HttpStatus.BAD_REQUEST, error.message)
    }
    logger.error('删除AI供应商配置失败:', error)
    return createErrorResponse(HttpStatus.INTERNAL_SERVER_ERROR, ErrorMessages.INTERNAL_ERROR)
  }
})
