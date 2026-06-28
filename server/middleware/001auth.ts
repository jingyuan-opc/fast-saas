import { verifyToken } from '~~/server/utils/jwt'
import type { JwtPayload } from '@@/shared/types/auth'
import { logger } from '@@/server/utils/logger'



/**
 * 服务器端JWT认证中间件
 * 应用于所有/server/api/开头的路由
 */
export default defineEventHandler(async (event) => {
  // 只对API路由应用认证中间件
  if (!event.path?.startsWith('/api/')) {
    return
  }

  if (event.path?.includes('_nuxt')) {
    return
  }

  // 跳过不需要认证的公开路由
  const publicRoutes = [
    '/api/auth/',
    '/api/upload/token',
    '/api/subscription/plans',
    '/api/credits/packages',
    '/api/webhooks/',
    '/api/template-creation/templates' // 模板创建相关API公开访问
  ]

  const path = event.path
  //console.log('server auth middleware:', path)
  if (publicRoutes.some(route => path.startsWith(route))) {
    return
  }

  if (path.startsWith('/api/admin')) {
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

    // 将用户信息注入到请求上下文中
    event.context.user = {
      id: payload.userId,
      email: payload.email,
      // role: payload.role,
      // username: payload.username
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