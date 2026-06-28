/**
 * Get Upload Token API Endpoint
 * GET /api/upload/token
 * Returns a upload token for client-side uploads to configured storage provider
 * No authentication required - returns public upload token
 */

import { StorageService } from '~~/server/support/storage/storage.service'
import type { ApiResponse } from '@@/shared/types/api'
import { logger } from '@@/server/utils/logger'



export default defineEventHandler(async (event): Promise<ApiResponse> => {
  // Only allow GET requests
  if (event.method !== 'GET') {
    return {
      code: 405,
      data: null,
      message: 'Method Not Allowed'
    }
  }

  try {
    // Generate upload token with 2 hour expiration
    const token = await StorageService.instance().getUploadToken({ expires: 7200 })

    // Return upload token
    return {
      code: 200,
      data: {
        token: token,
        domain: process.env.QINIU_DOMAIN
      }
    }

  } catch (error: unknown) {
    logger.error('Upload token API error:', error)

    return {
      code: 500,
      data: null,
      message: 'Failed to generate upload token'
    }
  }
})
