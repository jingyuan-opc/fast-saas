import type { ApiResponse } from '@@/shared/types/api'
import { userService } from '~~/server/services/user/user.service'
import { createErrorResponse, createSuccessResponse, HttpStatus } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event): Promise<ApiResponse<null>> => {
  if (event.method !== 'POST') {
    return createErrorResponse(405, 'Method Not Allowed')
  }

  const userId = event.context.user?.id
  if (!userId) {
    return createErrorResponse(401, 'Unauthorized')
  }

  const body = await readBody(event)
  const { currentPassword, newPassword } = body

  if (!currentPassword || !newPassword) {
    return createErrorResponse(400, 'Current password and new password are required')
  }

  try {
    await userService.changePassword(userId, currentPassword, newPassword)
    return createSuccessResponse(null, 'Password changed successfully')
  } catch (error: any) {
    logger.error('Change password API error:', error)

    // Map service errors to appropriate HTTP status codes
    if (error.message.includes('not found')) {
      return createErrorResponse(404, 'User not found')
    }

    if (error.message.includes('incorrect')) {
      return createErrorResponse(400, 'Current password is incorrect')
    }

    if (error.message.includes('Validation failed')) {
      return createErrorResponse(400, error.message)
    }

    return createErrorResponse(500, 'Failed to change password')
  }
})
