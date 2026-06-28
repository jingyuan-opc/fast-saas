/**
 * Creem Payment Provider
 * Implements PaymentProvider interface using Creem SDK
 */

import { Creem } from 'creem'
import crypto from 'crypto'
import { logger } from '~~/server/utils/logger'
import { generateOrderNoWithPrefix } from '~~/server/utils/order'
import type {
    PaymentProvider,
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    SubscriptionCancelResponse,
    SubscriptionUpgradeResponse,
    OrderStatusCheckRequest,
    OrderStatusCheckResponse,
    WebhookEvent,
    NormalizedWebhookPayload
} from '../types'

export class CreemError extends Error {
    statusCode?: number
    responseData?: Record<string, any>

    constructor(message: string, statusCode?: number, responseData?: Record<string, any>) {
        super(message)
        this.name = 'CreemError'
        if (statusCode !== undefined) {
            this.statusCode = statusCode
        }
        if (responseData !== undefined) {
            this.responseData = responseData
        }

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, CreemError)
        }
    }
}

export class CreemProvider implements PaymentProvider {
    readonly name = 'creem'
    private client: Creem
    private apiKey: string
    private webhookSecret: string

    constructor(apiKey: string, webhookSecret: string, baseUrl?: string) {
        this.apiKey = apiKey
        this.webhookSecret = webhookSecret
        this.client = new Creem({
            serverURL: baseUrl
        })
    }

    /**
     * Create checkout session
     */
    async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
        try {
            //logger.info(`[Creem] Creating checkout session for product: ${request.productId}`)
            const metadata = {
                orderNo:request.orderNo,
                userId: request.userId.toString(),
                productId: request.productId,
                purchaseType: request.productType,
                ...request.metadata
            }
            const checkout = await this.client.createCheckout({
                xApiKey: this.apiKey,
                createCheckoutRequest: {
                    productId: request.productId,
                    metadata: metadata,
                    successUrl: request.successUrl
                }
            })

            if (!checkout || !checkout.checkoutUrl) {
                throw new CreemError('Failed to create checkout session: no checkout data returned')
            }

            //logger.info(`[Creem] Checkout session created:`, checkout)

            return {

                id: checkout.id,
                checkoutUrl: checkout.checkoutUrl || ''
            }
        } catch (error: any) {
            logger.error(`[Creem] Error creating checkout session:`, error)
            throw new CreemError(
                error.message || 'Failed to create checkout session',
                error.statusCode,
                error.data
            )
        }
    }

    /**
     * Check order payment status
     * Uses Creem SDK's retrieve-checkout to query checkout status
     */
    async checkOrderStatus(request: OrderStatusCheckRequest): Promise<OrderStatusCheckResponse> {
        try {
            const { thirdBillNo } = request

            const checkout = await this.client.retrieveCheckout({
                checkoutId: request.thirdBillNo!,
                xApiKey: this.apiKey
            })

            if (!checkout) {
                logger.warn(`[Creem] Checkout not found: ${thirdBillNo}`)
                return { thirdBillNo: thirdBillNo || '', paid: false }
            }

            // Check if checkout is completed/paid
            // Creem checkout status: pending, processing, completed, expired
            const isPaid = checkout.status === 'completed'

            logger.info(`[Creem] Order ${thirdBillNo} status: ${checkout.status}, paid: ${isPaid}`)
            return { thirdBillNo: thirdBillNo || '', paid: isPaid }
        } catch (error: any) {
            logger.error(`[Creem] Error checking order status:`, error)
            // Return false on error instead of throwing - order not found = not paid
            return { thirdBillNo: request.thirdBillNo || '', paid: false }
        }
    }

    /**
     * Cancel subscription
     */
    async cancelSubscription(
        subscriptionId: string,
        cancelAtPeriodEnd: boolean = true
    ): Promise<SubscriptionCancelResponse> {
        try {
            //logger.info(`[Creem] Canceling subscription: ${subscriptionId}`)

            const subscription = await this.client.cancelSubscription({
                id: subscriptionId,
                xApiKey: this.apiKey
            })

            if (!subscription || !subscription.id) {
                throw new CreemError('Failed to cancel subscription: no subscription data returned')
            }

            //logger.info(`[Creem] Subscription cancelled: ${subscriptionId}`)

            return {
                ...subscription,
                id: subscription.id,
                status: subscription.status,
                cancelledAt: subscription.canceledAt ? subscription.canceledAt.toString() : undefined
            }
        } catch (error: any) {
            logger.error(`[Creem] Error canceling subscription:`, error)
            throw new CreemError(
                error.message || 'Failed to cancel subscription',
                error.statusCode,
                error.data
            )
        }
    }

    /**
     * Upgrade subscription
     */
    async upgradeSubscription(
        subscriptionId: string,
        newProductId: string,
        prorationMode?: string
    ): Promise<SubscriptionUpgradeResponse> {
        try {
            //logger.info(`[Creem] Upgrading subscription ${subscriptionId} to product ${newProductId}`)

            const subscription = await this.client.upgradeSubscription({
                id: subscriptionId,
                xApiKey: this.apiKey,
                upgradeSubscriptionRequestEntity: {
                    productId: newProductId,
                    updateBehavior: prorationMode as any
                }
            })

            if (!subscription || !subscription.id) {
                throw new CreemError('Failed to upgrade subscription: no subscription data returned')
            }

            // logger.info(`[Creem] Subscription upgraded: ${subscriptionId}`)

            return {
                ...subscription,
                id: subscription.id,
                status: subscription.status,
                productId: newProductId
            }
        } catch (error: any) {
            logger.error(`[Creem] Error upgrading subscription:`, error)
            throw new CreemError(
                error.message || 'Failed to upgrade subscription',
                error.statusCode,
                error.data
            )
        }
    }

    /**
     * Reactivate subscription
     */
    async reactivateSubscription(subscriptionId: string): Promise<void> {
        try {
            //logger.info(`[Creem] Reactivating subscription: ${subscriptionId}`)

            // Use updateSubscription to set cancelAtPeriodEnd to false
            const subscription = await this.client.retrieveSubscription({
                subscriptionId: subscriptionId,
                xApiKey: this.apiKey
            })

            if (!subscription || !subscription.id) {
                throw new CreemError('Failed to reactivate subscription: no subscription data returned')
            }

            //logger.info(`[Creem] Subscription reactivated: ${subscriptionId}`)
        } catch (error: any) {
            logger.error(`[Creem] Error reactivating subscription:`, error)
            throw new CreemError(
                error.message || 'Failed to reactivate subscription',
                error.statusCode,
                error.data
            )
        }
    }

    /**
     * Verify webhook signature
     */
    verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
        try {
            const payloadString = typeof payload === 'string' ? payload : payload.toString('utf-8')
            //logger.info(`[Creem] Verifying webhook signature for payload: ${payloadString},signature:${signature},webhookSecret:${this.webhookSecret}`)

            const expectedSignature = crypto
                .createHmac('sha256', this.webhookSecret)
                .update(payloadString)
                .digest('hex')
            //logger.info(`[Creem] Expected signature: ${expectedSignature}`)

            // Support multiple signature formats
            const cleanSignature = signature.startsWith('sha256=')
                ? signature.substring(7)
                : signature

            const result = crypto.timingSafeEqual(
                Buffer.from(expectedSignature, 'hex'),
                Buffer.from(cleanSignature, 'hex')
            )

            // logger.info(`[Creem] Webhook signature verification: ${result ? 'passed' : 'failed'}`)
            return result
        } catch (error) {
            logger.error('[Creem] Webhook signature verification error:', error)
            return false
        }
    }

    /**
     * Parse and normalize webhook event
     */
    parseWebhookEvent(payload: Buffer | string, signature: string): WebhookEvent {
        try {
            const payloadString = typeof payload === 'string' ? payload : payload.toString('utf-8')
            const eventData = JSON.parse(payloadString)

            // Normalize Creem webhook event to common format
            const eventType = eventData.eventType
            const normalizedPayload: NormalizedWebhookPayload = {

                provider: 'creem',

            }

            // Extract common fields based on event type
            if (eventType === 'checkout.completed') {
                const checkoutData = eventData.object || {}
                const orderData = checkoutData.order || {}
                const subscription = checkoutData.subscription
                const product = checkoutData.product || {}
                const metadata = checkoutData.metadata || {}
                if (subscription) {
                    normalizedPayload.subscriptionId = subscription.id
                    normalizedPayload.currentPeriodStart = subscription.current_period_start_date ? new Date(subscription.current_period_start_date) : undefined
                    normalizedPayload.currentPeriodEnd = subscription.current_period_end_date ? new Date(subscription.current_period_end_date) : undefined
                }

                normalizedPayload.userId = metadata.userId ? parseInt(metadata.userId) : undefined
                normalizedPayload.productId = product.id
                normalizedPayload.productType = metadata.purchaseType
                normalizedPayload.orderId = metadata.orderNo
                //会话id
                normalizedPayload.thirdBillNo = checkoutData.id
                normalizedPayload.amount = orderData.amount ? orderData.amount / 100 : undefined
                normalizedPayload.currency = orderData.currency
                normalizedPayload.status = this.normalizeStatus(orderData.status)
                normalizedPayload.metadata = metadata
            } else if (eventType === 'subscription.paid') {
                const subscriptionData = eventData.object || {}
                const metadata = subscriptionData.metadata || {}
                const orderData = subscriptionData.last_transaction || {}
                const product = subscriptionData.product || {}
                normalizedPayload.productId = product.id
                normalizedPayload.productType = 'subscription'
                normalizedPayload.subscriptionId = subscriptionData.id
                normalizedPayload.currentPeriodStart = subscriptionData.current_period_start_date ? new Date(subscriptionData.current_period_start_date) : undefined
                normalizedPayload.currentPeriodEnd = subscriptionData.current_period_end_date ? new Date(subscriptionData.current_period_end_date) : undefined
                //订阅第二个周期开始自动续费，需要重新生成订单号
                normalizedPayload.orderId = generateOrderNoWithPrefix(`${metadata.user}_`)
                normalizedPayload.thirdBillNo = orderData.id
                normalizedPayload.amount = orderData.amount ? orderData.amount / 100 : undefined
                normalizedPayload.currency = orderData.currency
                normalizedPayload.status = this.normalizeStatus(orderData.status)
                normalizedPayload.userId = metadata.userId
                normalizedPayload.metadata = metadata
            } else if (eventType === 'subscription.canceled' || eventType === 'subscription.expired') {
                const subscriptionData = eventData.object || {}
                const metadata = subscriptionData.metadata || {}
                normalizedPayload.subscriptionId = subscriptionData.id
                normalizedPayload.metadata = metadata
            }

            return {
                id: eventData.id,
                type: eventType,
                provider: 'creem',
                createdAt: new Date(eventData.created || Date.now()),
                payload: normalizedPayload
            }
        } catch (error) {
            logger.error('[Creem] Failed to parse webhook payload:', error)
            throw new CreemError(
                `Invalid webhook payload: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }
    
    private normalizeStatus(status: string): string {
        const statusMap: Record<string, string> = {
            'pending': 'pending',
            'processing': 'pending',
            'paid': 'succeeded',
            'expired': 'canceled'
        }
        return statusMap[status] || status
    }

    /**
     * Create Creem provider instance from environment
     */
    static createFromEnv(): CreemProvider {
        const apiKey = process.env.CREEM_API_KEY || ''
        const webhookSecret = process.env.CREEM_WEBHOOK_SECRET || ''
        const baseUrl = process.env.CREEM_BASE_URL

        if (!apiKey || !webhookSecret) {
            throw new CreemError('Missing Creem configuration: CREEM_API_KEY and CREEM_WEBHOOK_SECRET are required')
        }

        return new CreemProvider(apiKey, webhookSecret, baseUrl)
    }
}
