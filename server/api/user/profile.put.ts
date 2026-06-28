import type { ApiResponse } from '@@/shared/types/api'
import { userService } from '~~/server/services/user/user.service'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event): Promise<ApiResponse> => {
  if (event.method !== 'PUT') {
    return {
      code: 500,
      data: null,
      message: 'Method Not Allowed'
    }
  }

  try {
    const userId = event.context.user?.id
    if (!userId) {
      return {
        code: 500,
        data: null,
        message: 'Unauthorized'
      }
    }

    const body = await readBody(event)

    const result = await userService.updateProfile(userId, body)
    return createSuccessResponse(result)
  } catch (error) {
    logger.error('Failed to update user profile', error)
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Failed to update user profile'
    )
  }
})
