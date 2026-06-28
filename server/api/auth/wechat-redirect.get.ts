/**
 * 微信OAuth授权回调处理
 * 处理微信内置浏览器中的OAuth授权回调，获取用户openid
 */

import { defineEventHandler, getQuery, sendRedirect } from 'h3'
import { logger } from '@@/server/utils/logger'

export default defineEventHandler(async (event) => {
  const { code } = getQuery(event)

  if (!code) {
    logger.warn('[WeChat OAuth] Missing code parameter')
    return sendRedirect(event, '/checkout?error=missing_code')
  }

  try {
    const appid = process.env.WECHATPAY_APPID
    const appSecret = process.env.WECHATPAY_APP_SECRET

    if (!appid || !appSecret) {
      throw new Error('Missing WECHATPAY_APPID or WECHATPAY_APP_SECRET environment variable')
    }

    // 使用微信API换取openid
    const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${appid}&secret=${appSecret}&code=${code}&grant_type=authorization_code`
    logger.info(`[WeChat OAuth] Requesting access token: ${tokenUrl.substring(0, 100)}...`)

    const tokenResponse = await fetch(tokenUrl)
    const tokenData = await tokenResponse.json()

    if (tokenData.errcode) {
      logger.error(`[WeChat OAuth] Error getting access token: ${tokenData.errmsg}`)
      throw new Error(`WeChat OAuth error: ${tokenData.errmsg}`)
    }

    const openid = tokenData.openid
    logger.info(`[WeChat OAuth] Successfully obtained openid for user`)

    // 生成临时token（10分钟有效）
    const tempToken = Buffer.from(JSON.stringify({
      openid,
      expires: Date.now() + 600000 // 10分钟
    })).toString('base64')

    // 重定向回支付页面，携带临时token
    return sendRedirect(event, `/checkout?wechat_token=${tempToken}`)
  } catch (error) {
    logger.error('[WeChat OAuth] Error:', error)
    return sendRedirect(event, `/checkout?error=${encodeURIComponent(error.message)}`)
  }
})
