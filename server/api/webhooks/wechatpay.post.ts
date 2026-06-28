/**
 * WeChat Pay Webhook Handler
 * Handles async notifications from WeChat Pay payment provider
 *
 * WeChat Pay sends webhooks as JSON POST data with signature headers
 * Headers:
 * - Wechatpay-Timestamp: Request timestamp
 * - Wechatpay-Nonce: Random nonce
 * - Wechatpay-Signature: Request signature
 * - Wechatpay-Serial: Certificate serial number
 */

import { PaymentFactory } from '@@/server/support/payment'
import { paymentService } from '~~/server/services/billing/payment.service'
import { logger } from '@@/server/utils/logger'

/**
 * WeChat Pay Webhook Handler
 * Processes async notification events from WeChat Pay payment provider
 */
export default defineEventHandler(async (event) => {
    //https://pay.weixin.qq.com/doc/v3/merchant/4012791836
/*  {
    "id": "EV-2018022511223320873",
    "create_time": "2015-05-20T13:29:35+08:00",
    "resource_type": "encrypt-resource",
    "event_type": "TRANSACTION.SUCCESS",
    "summary": "支付成功",
    "resource": {
        "original_type": "transaction",
        "algorithm": "AEAD_AES_256_GCM",
        "ciphertext": "加密数据",
        "associated_data": "",
        "nonce": ""
    }
} */
    const rawBody = await readRawBody(event, 'utf8')

    // Extract signature headers
    const timestamp = getHeader(event, 'Wechatpay-Timestamp') || ''
    const nonce = getHeader(event, 'Wechatpay-Nonce') || ''
    const signature = getHeader(event, 'Wechatpay-Signature') || ''
    const serial = getHeader(event, 'Wechatpay-Serial') || ''

    logger.info('[WechatPay Webhook] Received webhook', {
        hasBody: !!rawBody,
        hasTimestamp: !!timestamp,
        hasNonce: !!nonce,
        hasSignature: !!signature,
        serial
    })

    if (!rawBody || !timestamp || !nonce || !signature) {
        logger.error('[WechatPay Webhook] Missing required fields', {
            hasBody: !!rawBody,
            hasTimestamp: !!timestamp,
            hasNonce: !!nonce,
            hasSignature: !!signature
        })
        throw createError({
            statusCode: 400,
            statusMessage: 'Bad Request',
            message: 'Missing required headers or body'
        })
    }

    try {
        // Get WeChat Pay provider
        const provider = PaymentFactory.getProvider('wechatpay') as any

        // Verify webhook signature using SDK's verifySign method
        const isValid = await provider.verifyWebhookSignature(rawBody, signature, timestamp, nonce, serial)

        if (!isValid) {
            logger.error('[WechatPay Webhook] Invalid signature')
            throw createError({
                statusCode: 401,
                statusMessage: 'Unauthorized',
                message: 'Invalid signature'
            })
        }

        logger.info('[WechatPay Webhook] Signature verified')

        // Parse and normalize webhook event
        const webhookEvent = provider.parseWebhookEvent(rawBody, timestamp, nonce)

        logger.info('[WechatPay Webhook] Parsed webhook event', {
            id: webhookEvent.id,
            type: webhookEvent.type,
            productId: webhookEvent.payload.productId,
            userId: webhookEvent.payload.userId
        })

        // Process webhook event with idempotency
        await paymentService.processWebhookEvent(webhookEvent)

        // Return success response to WeChat Pay
        // WeChat Pay expects JSON response with code and message
        return {
            code: 'SUCCESS',
            message: '成功'
        }
    } catch (error: any) {
        logger.error('[WechatPay Webhook] Error processing webhook:', error)

        // Re-throw HTTP errors
        if (error.statusCode) {
            throw error
        }

        // Return 500 for other errors
        throw createError({
            statusCode: 500,
            statusMessage: 'Internal Server Error',
            message: error.message || 'Failed to process webhook'
        })
    }
})
