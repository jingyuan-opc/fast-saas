/**
 * Stripe Payment Provider
 * Implements PaymentProvider interface using Stripe SDK
 */

import Stripe from 'stripe'
import { logger } from '@@/server/utils/logger'
import dayjs from 'dayjs'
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

export class StripeError extends Error {
    statusCode?: number
    responseData?: Record<string, any>

    constructor(message: string, statusCode?: number, responseData?: Record<string, any>) {
        super(message)
        this.name = 'StripeError'
        if (statusCode !== undefined) {
            this.statusCode = statusCode
        }
        if (responseData !== undefined) {
            this.responseData = responseData
        }

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, StripeError)
        }
    }
}

export class StripeProvider implements PaymentProvider {
    readonly name = 'stripe'
    private client: Stripe
    private webhookSecret: string

    constructor(apiKey: string, webhookSecret: string) {
        this.client = new Stripe(apiKey, {
            apiVersion: '2025-11-17.clover'
        })
        this.webhookSecret = webhookSecret
    }

    /**
     * Create checkout session
     */
    async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
        try {
            //logger.info(`[Stripe] Creating checkout session for price: ${request.productId}`)
            const metadata = {
                orderNo: request.orderNo,
                userId: request.userId.toString(),
                productId: request.productId,
                purchaseType: request.productType,
                ...request.metadata
            }
            const session = await this.client.checkout.sessions.create({
                mode: request.mode || 'subscription',
                success_url: request.successUrl,
                line_items: [
                    {
                        price: request.productId, // Stripe uses price ID
                        quantity: 1
                    }
                ],
                // cancel_url: request.cancelUrl || `${process.env.APP_URL}/billing/cancel`,
                metadata: metadata
            })

            // logger.info(`[Stripe] Checkout session created:`, session)

            return {
                id: session.id,
                checkoutUrl: session.url || '',
                invoce: session.invoice?.toString
            }
        } catch (error: any) {
            logger.error(`[Stripe] Error creating checkout session:`, error)
            throw new StripeError(
                error.message || 'Failed to create checkout session',
                error.statusCode,
                error.raw
            )
        }
    }

    /**
     * Check order payment status
     * Uses Stripe SDK's checkout.sessions.retrieve to query session status
     */
    async checkOrderStatus(request: OrderStatusCheckRequest): Promise<OrderStatusCheckResponse> {
        try {
            const { thirdBillNo } = request

            const session = await this.client.checkout.sessions.retrieve(thirdBillNo!)

            if (!session) {
                logger.warn(`[Stripe] Checkout session not found: ${thirdBillNo}`)
                return { thirdBillNo: thirdBillNo || '', paid: false }
            }

            // Check if payment is completed
            // Stripe session payment_status: 'paid', 'unpaid', 'no_payment_required'
            const isPaid = session.payment_status === 'paid' && session.status === 'complete'

            logger.info(`[Stripe] Order ${thirdBillNo} payment_status: ${session.payment_status}, status: ${session.status}, paid: ${isPaid}`)
            return { thirdBillNo: thirdBillNo || '', paid: isPaid }
        } catch (error: any) {
            logger.error(`[Stripe] Error checking order status:`, error)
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
            //logger.info(`[Stripe] Canceling subscription: ${subscriptionId}`)

            let subscription: Stripe.Subscription

            if (cancelAtPeriodEnd) {
                subscription = await this.client.subscriptions.update(subscriptionId, {
                    cancel_at_period_end: true
                })
            } else {
                subscription = await this.client.subscriptions.cancel(subscriptionId)
            }

            //logger.info(`[Stripe] Subscription cancelled: ${subscriptionId}`)

            return {
                ...subscription,
                id: subscription.id,
                status: subscription.status,
                cancelledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : undefined
            }
        } catch (error: any) {
            logger.error(`[Stripe] Error canceling subscription:`, error)
            throw new StripeError(
                error.message || 'Failed to cancel subscription',
                error.statusCode,
                error.raw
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
            //logger.info(`[Stripe] Upgrading subscription ${subscriptionId} to price ${newProductId}`)

            // Get current subscription
            const currentSubscription = await this.client.subscriptions.retrieve(subscriptionId)

            // Update subscription with new price
            const subscription = await this.client.subscriptions.update(subscriptionId, {
                items: [
                    {
                        id: currentSubscription.items.data[0].id,
                        price: newProductId
                    }
                ],
                proration_behavior: prorationMode === 'proration-none' ? 'none' :
                    prorationMode === 'proration-immediate' ? 'always_invoice' :
                        'create_prorations'
            })

            //logger.info(`[Stripe] Subscription upgraded: ${subscriptionId}`)

            return {
                ...subscription,
                id: subscription.id,
                status: subscription.status,
                productId: newProductId
            }
        } catch (error: any) {
            logger.error(`[Stripe] Error upgrading subscription:`, error)
            throw new StripeError(
                error.message || 'Failed to upgrade subscription',
                error.statusCode,
                error.raw
            )
        }
    }

    /**
     * Reactivate subscription
     */
    async reactivateSubscription(subscriptionId: string): Promise<void> {
        try {
            // logger.info(`[Stripe] Reactivating subscription: ${subscriptionId}`)

            await this.client.subscriptions.update(subscriptionId, {
                cancel_at_period_end: false
            })

            //logger.info(`[Stripe] Subscription reactivated: ${subscriptionId}`)
        } catch (error: any) {
            logger.error(`[Stripe] Error reactivating subscription:`, error)
            throw new StripeError(
                error.message || 'Failed to reactivate subscription',
                error.statusCode,
                error.raw
            )
        }
    }

    /**
     * Verify webhook signature
     */
    verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
        try {
            const payloadBuffer = typeof payload === 'string' ? Buffer.from(payload) : payload

            // Stripe will throw an error if signature is invalid
            this.client.webhooks.constructEvent(
                payloadBuffer,
                signature,
                this.webhookSecret
            )

            // logger.info(`[Stripe] Webhook signature verification: passed`)
            return true
        } catch (error) {
            logger.error('[Stripe] Webhook signature verification error:', error)
            return false
        }
    }

    /**
     * Parse and normalize webhook event
     * https://docs.stripe.com/get-started/use-cases/saas-subscriptions
     */
    parseWebhookEvent(payload: Buffer | string, signature: string): WebhookEvent {
        try {
            const payloadBuffer = typeof payload === 'string' ? Buffer.from(payload) : payload
            const event = this.client.webhooks.constructEvent(
                payloadBuffer,
                signature,
                this.webhookSecret
            )

            const eventData = event.data
            const eventType = event.type
            const eventId = event.id
            const normalizedPayload: NormalizedWebhookPayload = {
                provider: 'stripe',

            }

            if (eventType === 'checkout.session.completed') {
                const session = eventData.object as Stripe.Checkout.Session
                const metadata = session.metadata || {}
                //按照官方文档，收到事件表示支付完成了
                // https://docs.stripe.com/get-started/use-cases/saas-subscriptions
                normalizedPayload.userId = metadata.userId ? parseInt(metadata.userId) : undefined
                normalizedPayload.productId = session.metadata?.productId // For one-time purchase
                normalizedPayload.orderId = metadata.orderNo
                normalizedPayload.productType = metadata.purchaseType
                //invoice在invoice.paid中会存在，可以通过这个判断首次购买是否创建了订单
                normalizedPayload.thirdBillNo = session.invoice
                normalizedPayload.amount = session.amount_total / 100
                normalizedPayload.currency = session.currency || 'usd'
                normalizedPayload.status = 'succeeded'
                normalizedPayload.metadata = metadata
                normalizedPayload.subscriptionId = session.subscription as string
                if (normalizedPayload.subscriptionId) {
                    normalizedPayload.currentPeriodStart = new Date()
                    normalizedPayload.currentPeriodEnd = dayjs().add(1, 'months').toDate()

                }

            } else if (eventType === 'invoice.paid') {
                //周期性付款完成事件，适用于更新订阅计划有效期

                const invoice = eventData.object as Stripe.Invoice
                const subscription = invoice.lines.data[0]
                const subscriptionId = subscription.parent?.subscription_item_details?.subscription

                //实际这里不会有元数据
                const metadata = invoice.metadata || {} // Invoice metadata

                // If invoice metadata is empty, we might miss userId. 
                // In a real robust implementation we might fetch subscription here if needed, 
                // but for now let's map what we have.
                // Note: Stripe copies subscription metadata to invoice if configured, but not always default.

                // normalizedPayload.userId = metadata.userId ? parseInt(metadata.userId) : undefined
                normalizedPayload.productId = subscription.pricing?.price_details?.price // 计划表中的product_id
                normalizedPayload.productType = 'subscription'
                normalizedPayload.subscriptionId = subscriptionId || ''
                normalizedPayload.currentPeriodStart = new Date(subscription.period.start * 1000)
                normalizedPayload.currentPeriodEnd = new Date(subscription.period.end * 1000)
                //订阅第二个周期开始自动续费，需要重新生成订单号
                normalizedPayload.orderId = generateOrderNoWithPrefix(`stripe_`)
                // invoice_id作为第三方账单号，以解决创建首次购买时重复订单记录问题
                normalizedPayload.thirdBillNo = invoice.id
                normalizedPayload.amount = subscription.amount / 100
                normalizedPayload.currency = invoice.currency
                // 收到这个事件，表示周期性付款完成事件，状态一定是完成状态succeeded
                normalizedPayload.status = 'succeeded'
                normalizedPayload.metadata = metadata
            } else if (eventType === 'customer.subscription.deleted') {
                const subscription = eventData.object as Stripe.Subscription
                normalizedPayload.subscriptionId = subscription.id
            } else if (eventType === 'invoice.payment_failed') {
                //到期未能成功续费
                const invoice = eventData.object as Stripe.Invoice
                const subscription = invoice.lines.data[0]
                const subscriptionId = subscription.parent?.subscription_item_details?.subscription
                normalizedPayload.subscriptionId = subscriptionId||''

            }

            return {
                id: eventId,
                type: eventType,
                provider: 'stripe',
                createdAt: new Date(eventData.created * 1000),
                payload: normalizedPayload
            }
        } catch (error) {
            logger.error('[Stripe] Failed to parse webhook payload:', error)
            throw new StripeError(
                `Invalid webhook payload: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Normalize Stripe event types to common format
     */
    private normalizeEventType(stripeEventType: string): string {
        const eventTypeMap: Record<string, string> = {
            'checkout.session.completed': 'checkout.completed',
            'customer.subscription.created': 'subscription.created',
            'customer.subscription.updated': 'subscription.updated',
            'customer.subscription.deleted': 'subscription.canceled',
            'invoice.paid': 'subscription.paid',
            'invoice.payment_failed': 'payment.failed'
        }

        return eventTypeMap[stripeEventType] || stripeEventType
    }

    /**
     * Normalize Stripe payment status to common format
     */
    private normalizeStatus(status: string): string {
        //'no_payment_required' | 'paid' | 'unpaid';
        const statusMap: Record<string, string> = {
            'paid': 'succeeded',
            'unpaid': 'pending',
            'draft': 'pending',
            'open': 'pending',
            'uncollectible': 'canceled',
            'void': 'canceled'
        }
        return statusMap[status] || status
    }

    /**
     * Create Stripe provider instance from environment
     */
    static createFromEnv(): StripeProvider {
        const apiKey = process.env.STRIPE_API_KEY || ''
        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ''

        if (!apiKey || !webhookSecret) {
            throw new StripeError('Missing Stripe configuration: STRIPE_API_KEY and STRIPE_WEBHOOK_SECRET are required')
        }

        return new StripeProvider(apiKey, webhookSecret)
    }
}
