/**
 * Stripe Webhook Handler
 * 关于stripe的事件问题：
 * 1.checkout.session.complete事件才能获取到传入的meta信息，但是没有订阅的详细数据，有订阅id
 * 2.stripe的付款完成事件中可以获取到订阅详细，但无法获取meta信息，而且是先于checkout.session.complete事件发送的，因此首次购买订阅所有处理都要在checkout.session.complete完成
 * 3.后续的自动付费可以在付款完成中正常处理
 */

import { PaymentFactory } from '@@/server/support/payment'
import { paymentService } from '~~/server/services/billing/payment.service'
import { logger } from '@@/server/utils/logger'
import { createSuccessResponse } from '@@/shared/types/api'

export default defineEventHandler(async (event) => {
    // Get raw request body
    const rawBody = await readRawBody(event, 'utf8')
    const signature = getHeader(event, 'stripe-signature') || ''

    if (!rawBody || !signature) {
        logger.error('[Stripe Webhook] Missing webhook body or signature')
        throw createError({
            statusCode: 400,
            statusMessage: 'Bad Request',
            message: 'Missing required fields'
        })
    }

    //logger.info('[Stripe Webhook] Received webhook', {rawBody:rawBody })

    try {
        // Get Stripe provider
        const provider = PaymentFactory.getProvider('stripe')

        // Verify webhook signature
        const isValid = provider.verifyWebhookSignature(rawBody, signature)
        if (!isValid) {
            logger.error('[Stripe Webhook] Invalid webhook signature')
            throw createError({
                statusCode: 401,
                statusMessage: 'Unauthorized',
                message: 'Invalid signature'
            })
        }

        // Parse and normalize webhook event
        const webhookEvent = provider.parseWebhookEvent(rawBody, signature)
        logger.info('[Stripe Webhook] Parsed webhook event', {
            type: webhookEvent.type,
            id: webhookEvent.id,
            provider: webhookEvent.provider,
            payload:webhookEvent.payload
        })

        // Process webhook event with idempotency
        // 首次购买，事件顺序是：
        // 1.checkout.session.complete
        // 2.invoice.paid
        await paymentService.processWebhookEvent(webhookEvent)

        return createSuccessResponse({ processed: true }, 'Webhook processed successfully')
    } catch (error: any) {
        logger.error('[Stripe Webhook] Error processing webhook:', error)

        // Re-throw HTTP errors
        if (error.statusCode) {
            throw error
        }

        // Return 500 for other errors
        throw createError({
            statusCode: 500,
            statusMessage: 'Internal Server Error',
            message: 'Failed to process webhook'
        })
    }
})
