/**
 * Alipay Webhook Handler
 * Handles async notifications from Alipay payment provider
 *
 * Alipay sends webhooks as form-encoded POST data (application/x-www-form-urlencoded)
 * The handler needs to parse the form data and verify the signature
 */

import { PaymentFactory } from '@@/server/support/payment'
import { paymentService } from '~~/server/services/billing/payment.service'
import { logger } from '@@/server/utils/logger'

/**
 * Alipay Webhook Handler
 * Processes async notification events from Alipay payment provider
 */
export default defineEventHandler(async (event) => {
    // Alipay sends form-encoded POST data
    // Need to read the raw body and parse it
    //无加密，直接验证签名即可
    //https://opendocs.alipay.com/open-v3/05w3qh?pathHash=78bd7a2c
    const rawBody = await readRawBody(event, 'utf8')
    logger.info('[Alipay Webhook]  webhook body', rawBody)
    if (!rawBody) {
        logger.error('[Alipay Webhook] Missing webhook body')
        throw createError({
            statusCode: 400,
            statusMessage: 'Bad Request',
            message: 'Missing required fields'
        })
    }

    try {
        // Parse form-encoded data
        const formData = new URLSearchParams(rawBody)
        const webhookData: Record<string, string> = {}
        for (const [key, value] of formData.entries()) {
            webhookData[key] = value
        }
      
        logger.info('[Alipay Webhook] Received webhook', {
            tradeNo: webhookData.trade_no,
            outTradeNo: webhookData.out_trade_no,
            tradeStatus: webhookData.trade_status
        })

        // Get Alipay provider
        const provider = PaymentFactory.getProvider('alipay')

        // Verify webhook signature
        // Alipay signature is in the 'sign' field
        const signature = webhookData.sign || ''
        const eventData = JSON.stringify(webhookData)
        const isValid = provider.verifyWebhookSignature(eventData, signature)

        if (!isValid) {
            logger.error('[Alipay Webhook] Invalid webhook signature')
            throw createError({
                statusCode: 401,
                statusMessage: 'Unauthorized',
                message: 'Invalid signature'
            })
        }

        // Parse and normalize webhook event
        const webhookEvent = provider.parseWebhookEvent(eventData, signature)

        logger.info('[Alipay Webhook] Parsed webhook event', {
            id: webhookEvent.id,
            type: webhookEvent.type,
            productId: webhookEvent.payload.productId,
            userId: webhookEvent.payload.userId
        })

        // Process webhook event with idempotency
        await paymentService.processWebhookEvent(webhookEvent)

        // Return success response to Alipay
        // Alipay expects a plain "success" response
        return 'success'
    } catch (error: any) {
        logger.error('[Alipay Webhook] Error processing webhook:', error)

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
