/**
 * Alipay Payment Provider
 * Implements PaymentProvider interface using Alipay SDK
 * Supports one-time payment for credit packages
 */

import { AlipaySdk } from 'alipay-sdk'
import { logger } from '~~/server/utils/logger'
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

export class AlipayError extends Error {
    statusCode?: number
    responseData?: Record<string, any>

    constructor(message: string, statusCode?: number, responseData?: Record<string, any>) {
        super(message)
        this.name = 'AlipayError'
        if (statusCode !== undefined) {
            this.statusCode = statusCode
        }
        if (responseData !== undefined) {
            this.responseData = responseData
        }

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, AlipayError)
        }
    }
}

export class AlipayProvider implements PaymentProvider {
    readonly name = 'alipay'
    private client: AlipaySdk
    private appId: string
    private gateway: string

    constructor(appId: string, privateKey: string, alipayPublicKey: string, gateway?: string) {
        this.appId = appId
        this.gateway = gateway || 'https://openapi.alipay.com/gateway.do'

        this.client = new AlipaySdk({
            appId,
            privateKey,
            alipayPublicKey,
            gateway: this.gateway,
            charset: 'utf-8',
            version: '1.0',
            signType: 'RSA2'
        })
    }

    /**
     * Create checkout session - Generate Alipay payment URL
     * Uses alipay.trade.page.pay for PC web payment
     * Uses alipay.trade.wap.pay for mobile H5 payment
     */
    async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
        try {
            logger.info(`[Alipay] Creating checkout session for product: ${request.productId}, platform: ${request.plat || 'pc'}`)

            // Detect platform - mobile or PC
            const isMobile = request.plat === 'h5' || request.plat === 'mobile'

            // Parse amount from metadata or use default
            const amount = request.amount//元，不支持外币
            const subject = request.metadata?.subject || '积分购买'
            const body = request.metadata?.body || '购买积分'

            //商户订单号:由商家自定义，64个字符以内，仅支持字母、数字、下划线且需保证在商户端不重复。
            const outTradeNo = request.orderNo
            // 回传参数，公共回传参数，如果请求时传递了该参数，则返回的异步通知会原样传回。本参数必须进行 UrlEncode 之后才可传入。
            const passback_params = encodeURIComponent(JSON.stringify({
                userId: request.userId,
                productId: request.productId,
                productType: request.productType
            }))
            // https://opendocs.alipay.com/open-v3/2423fad5_alipay.trade.page.pay (PC)
            // https://opendocs.alipay.com/open-v3/0a8e8d_alipay.trade.wap.pay (Mobile H5)
            /***
             * time_expire可选string(32)
            【描述】订单绝对超时时间。
            格式为yyyy-MM-dd HH:mm:ss。超时时间范围：1m~15d。
            注：time_expire和timeout_express两者只需传入一个或者都不传，两者均传入时，优先使用time_expire。
            【示例值】2016-12-31 10:05:01
             *
             */
            // Build bizContent based on platform
            const bizContent = {
                out_trade_no: outTradeNo,
                product_code: isMobile ? 'QUICK_WAP_PAY' : 'FAST_INSTANT_TRADE_PAY',
                ...(isMobile ? {} : { qr_pay_mode: 2 }), // qr_pay_mode only for PC
                total_amount: amount,
                subject: subject,
                body: body,
                notify_url: `${process.env.SITE_DOMAIN}/api/webhooks/alipay`,
                passback_params: passback_params
            }

            // Select API method based on platform
            const apiMethod = isMobile ? 'alipay.trade.wap.pay' : 'alipay.trade.page.pay'

            // Generate payment URL using pageExecute
            const paymentUrl = this.client.pageExecute(apiMethod, 'GET', {
                bizContent,
                return_url: request.successUrl
            })

            if (!paymentUrl) {
                throw new AlipayError('Failed to create payment URL: no URL returned')
            }

            logger.info(`[Alipay] Payment URL created: ${paymentUrl.substring(0, 100)}...`)

            return {

                checkoutUrl: paymentUrl
            }
        } catch (error: any) {
            logger.error(`[Alipay] Error creating checkout session:`, error)
            throw new AlipayError(
                error.message || 'Failed to create checkout session',
                error.statusCode,
                error.data
            )
        }
    }

    /**
     * Check order payment status
     * Uses Alipay SDK's alipay.trade.query to query order status
     */
    async checkOrderStatus(request: OrderStatusCheckRequest): Promise<OrderStatusCheckResponse> {
        try {
            const { orderId } = request

            // Use SDK's exec method to call alipay.trade.query
            const result = await this.client.exec('alipay.trade.query', {
                bizContent: {

                    out_trade_no: orderId
                }
            })

            // Alipay trade.query response structure:
            // {
            //   code: "10000",
            //   msg: "Success",
            //   tradeStatus: "TRADE_SUCCESS" | "TRADE_FINISHED" | "WAIT_BUYER_PAY" | "TRADE_CLOSED"
            //   trade_no: "第三方支付宝交易号"
            // }
            const isSuccessful = result.code === '10000'
            const thirdBillNo = result.trade_no || ''

            if (!isSuccessful) {
                logger.warn(`[Alipay] Query failed for order ${orderId}: ${result.msg}`)
                return { thirdBillNo, paid: false }
            }

            // Check if trade is successful
            // TRADE_SUCCESS: 交易支付成功
            // TRADE_FINISHED: 交易结束，不可退款
            const isPaid = result.tradeStatus === 'TRADE_SUCCESS' || result.tradeStatus === 'TRADE_FINISHED'

            logger.info(`[Alipay] Order ${orderId} tradeStatus: ${result.tradeStatus}, paid: ${isPaid}`)
            return { thirdBillNo, paid: isPaid }
        } catch (error: any) {
            logger.error(`[Alipay] Error checking order status:`, error)
            // Return false on error instead of throwing - order not found = not paid
            return { thirdBillNo: '', paid: false }
        }
    }

    /**
     * Cancel subscription - NOT SUPPORTED for Alipay (one-time payment only)
     */
    async cancelSubscription(
        subscriptionId: string,
        cancelAtPeriodEnd: boolean = true
    ): Promise<SubscriptionCancelResponse> {
        throw new AlipayError('Subscription operations are not supported for Alipay one-time payment provider')
    }

    /**
     * Upgrade subscription - NOT SUPPORTED for Alipay (one-time payment only)
     */
    async upgradeSubscription(
        subscriptionId: string,
        newProductId: string,
        prorationMode?: string
    ): Promise<SubscriptionUpgradeResponse> {
        throw new AlipayError('Subscription operations are not supported for Alipay one-time payment provider')
    }

    /**
     * Reactivate subscription - NOT SUPPORTED for Alipay (one-time payment only)
     */
    async reactivateSubscription(subscriptionId: string): Promise<void> {
        throw new AlipayError('Subscription operations are not supported for Alipay one-time payment provider')
    }

    /**
     * Verify webhook signature
     * Alipay uses RSA2 signature verification
     */
    verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
        try {
            // Alipay sends webhook data as form-encoded POST
            // The payload is already parsed as object by the time it reaches here
            // We need to verify the signature using the SDK
            const postData = typeof payload === 'string' ? JSON.parse(payload) : payload

            // Use checkNotifySignV2 for verification (recommended by Alipay SDK)
            const isValid = this.client.checkNotifySignV2(postData)

            logger.info(`[Alipay] Webhook signature verification: ${isValid ? 'passed' : 'failed'}`)
            return isValid
        } catch (error) {
            logger.error('[Alipay] Webhook signature verification error:', error)
            return false
        }
    }

    /**
     * Parse and normalize webhook event
     * Alipay async notification format:
     * {
     *   out_trade_no: "merchant_order_id",
     *   trade_no: "alipay_trade_id",
     *   total_amount: "99.00",
     *   trade_status: "TRADE_SUCCESS" | "TRADE_FINISHED",
     *   ...
     * }
     */
    parseWebhookEvent(payload: Buffer | string, signature: string): WebhookEvent {
        try {
            // Parse payload (form-encoded data converted to object)
            const eventData = typeof payload === 'string' ? JSON.parse(payload) : payload

            // Normalize Alipay webhook event to common format
            const eventType = 'checkout.completed'
            const normalizedPayload: NormalizedWebhookPayload = {
                provider: 'alipay'
            }

            // Extract common fields from Alipay notification
            normalizedPayload.thirdBillNo = eventData.trade_no
            normalizedPayload.orderId = eventData.out_trade_no
            normalizedPayload.amount = eventData.total_amount ? parseFloat(eventData.total_amount) : undefined
            normalizedPayload.currency = eventData.currency || 'CNY'
            normalizedPayload.status = this.normalizeStatus(eventData.trade_status)

            // Extract metadata if available
            if (eventData.passback_params) {
                try {
                    normalizedPayload.metadata = JSON.parse(eventData.passback_params)
                } catch {
                    normalizedPayload.metadata = { raw: eventData.passback_params }
                }
            }

            // Extract product info from metadata
            if (normalizedPayload.metadata) {
                normalizedPayload.productId = normalizedPayload.metadata.productId
                normalizedPayload.productType = normalizedPayload.metadata.productType || 'credit_package'
                normalizedPayload.userId = normalizedPayload.metadata.userId ? parseInt(normalizedPayload.metadata.userId) : undefined
            }

            return {
                id: eventData.trade_no,
                type: eventType,
                provider: 'alipay',
                createdAt: eventData.gmt_payment ? new Date(eventData.gmt_payment) : new Date(),
                payload: normalizedPayload
            }
        } catch (error) {
            logger.error('[Alipay] Failed to parse webhook payload:', error)
            throw new AlipayError(
                `Invalid webhook payload: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Normalize Alipay trade status to standard event type
     */
    private normalizeEventType(tradeStatus: string): string {
        // Map Alipay trade status to standard event types
        switch (tradeStatus) {
            case 'TRADE_SUCCESS':
            case 'TRADE_FINISHED':
                return 'checkout.completed'
            case 'WAIT_BUYER_PAY':
                return 'checkout.pending'
            case 'TRADE_CLOSED':
                return 'checkout.closed'
            default:
                return `unknown.${tradeStatus}`
        }
    }

    private normalizeStatus(status: string): string {
        //交易状态：WAIT_BUYER_PAY（交易创建，等待买家付款）、TRADE_CLOSED（未付款交易超时关闭，或支付完成后全额退款）、TRADE_SUCCESS（交易支付成功）、TRADE_FINISHED（交易结束，不可退款）
        const statusMap: Record<string, string> = {
            'TRADE_SUCCESS': 'succeeded',
            'TRADE_FINISHED': 'succeeded',

            'WAIT_BUYER_PAY': 'pending',
            'TRADE_CLOSED': 'canceled'

        }
        return statusMap[status] || status
    }

    /**
     * Create Alipay provider instance from environment
     */
    static createFromEnv(): AlipayProvider {
        const appId = process.env.ALIPAY_APP_ID || ''
        const privateKey = process.env.ALIPAY_PRIVATE_KEY || ''
        const alipayPublicKey = process.env.ALIPAY_PUBLIC_KEY || ''
        const gateway = process.env.ALIPAY_GATEWAY

        if (!appId || !privateKey || !alipayPublicKey) {
            throw new AlipayError('Missing Alipay configuration: ALIPAY_APP_ID, ALIPAY_PRIVATE_KEY, and ALIPAY_PUBLIC_KEY are required')
        }

        return new AlipayProvider(appId, privateKey, alipayPublicKey, gateway)
    }
}
