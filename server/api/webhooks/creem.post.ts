/**
 * Unified Webhook Handler
 * Handles webhooks from any payment provider
 */

import { PaymentFactory } from '@@/server/support/payment'
import { paymentService } from '~~/server/services/billing/payment.service'
import { logger } from '@@/server/utils/logger'
import { createSuccessResponse } from '@@/shared/types/api'

/**
 * Creem Webhook Handler
 * Processes webhook events from Creem payment provider
 */
export default defineEventHandler(async (event) => {
  // Get raw request body
  const rawBody = await readRawBody(event, 'utf8')
  const signature = getHeader(event, 'creem-signature') || getHeader(event, 'x-creem-signature') || ''

  if (!rawBody || !signature) {
    logger.error('[Creem Webhook] Missing webhook body or signature')
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Missing required fields'
    })
  }

  // logger.info('[Creem Webhook] Received webhook', { signature: signature })

  try {
    // Get Creem provider
    const provider = PaymentFactory.getProvider('creem')

    // Verify webhook signature
    const isValid = provider.verifyWebhookSignature(rawBody, signature)
    if (!isValid) {
      logger.error('[Creem Webhook] Invalid webhook signature')
      throw createError({
        statusCode: 401,
        statusMessage: 'Unauthorized',
        message: 'Invalid signature'
      })
    }

    // Parse and normalize webhook event
    const webhookEvent = provider.parseWebhookEvent(rawBody,signature)
   // logger.info('[Creem Webhook] Parsed webhook event', webhookEvent)

    // Process webhook event with idempotency
    await paymentService.processWebhookEvent(webhookEvent)

    return createSuccessResponse({ processed: true }, 'Webhook processed successfully')
  } catch (error: any) {
    logger.error('[Creem Webhook] Error processing webhook:', error)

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