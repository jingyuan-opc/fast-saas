import { verifyToken } from '~~/server/utils/jwt'
import type { JwtPayload } from '@@/shared/types/auth'
import { logger } from '@@/server/utils/logger'



/**
 * 服务器端JWT认证中间件
 * 应用于所有/server/api/开头的路由
 */
export default defineEventHandler(async (event) => {
  // 只对admin路由应用认证中间件
  if (!event.path?.startsWith('/api/admin')) {
    return
  }



  // 获取Authorization头
  const authHeader = getRequestHeader(event, 'authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Missing or invalid authorization token'
    })
  }

  const token = authHeader.slice(7) // 去掉 'Bearer ' 前缀

  try {
    // 验证token
    const payload = await verifyToken(token) as JwtPayload

    if (!payload || !payload.userId) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: 'Invalid token payload'
      })
    }
    if (!process.env.ADMIN_USER_ID) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Internal Server Error',
        message: 'ADMIN_USER_ID environment variable is not set'
      })
    }
    if (!process.env.ADMIN_USER_ID.split(',').includes(payload.userId)) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: 'Only admin user can access this resource'
      })
    }
    // 将用户信息注入到请求上下文中
    event.context.user = {
      id: payload.userId
    }

  } catch (error) {
    logger.error('JWT verification error:', error)

    if (error instanceof Error && error.message.includes('expired')) {
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: 'Token expired'
      })
    }

    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Invalid token'
    })
  }
})