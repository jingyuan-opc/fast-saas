/**
 * WeChat Pay Payment Provider
 * Implements PaymentProvider interface using WeChat Pay API v3
 * Supports Native payment (QR code) for one-time credit package purchases
 *
 * Note: WeChat Pay Native payment does NOT support subscriptions.
 * For subscription functionality, you would need to integrate with
 * WeChat Pay Papay (entrusted payment) or other products.
 *
 * SDK Reference: https://github.com/klover2/wechatpay-node-v3-ts
 */

import WxPay from 'wechatpay-node-v3'
import { readFileSync } from 'fs'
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

export class WechatPayError extends Error {
    statusCode?: number
    responseData?: Record<string, any>

    constructor(message: string, statusCode?: number, responseData?: Record<string, any>) {
        super(message)
        this.name = 'WechatPayError'
        if (statusCode !== undefined) {
            this.statusCode = statusCode
        }
        if (responseData !== undefined) {
            this.responseData = responseData
        }

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, WechatPayError)
        }
    }
}

export class WechatPayProvider implements PaymentProvider {
    readonly name = 'wechatpay'
    private client: WxPay
    private notifyUrl: string

    constructor(config: {
        appid: string
        mchid: string
        publicKey: Buffer
        privateKey: Buffer
        notifyUrl: string
    }) {
        this.client = new WxPay({
            appid: config.appid,
            mchid: config.mchid,
            publicKey: config.publicKey,
            privateKey: config.privateKey,
        })
        this.notifyUrl = config.notifyUrl
    }

    /**
     * Read file content as Buffer
     * Supports both file path and direct content
     */
    private static readAsBuffer(input: string): Buffer {
        // Check if input looks like a file path
        const isFilePath = /^\.?\.\//.test(input) ||
            input.includes('/') ||
            input.includes('\\') ||
            /\.(pem|crt|key)$/.test(input)

        if (isFilePath) {
            try {
                return readFileSync(input)
            } catch (error) {
                logger.warn(`[WechatPay] Failed to read file: ${input}, using as direct content`)
                return Buffer.from(input)
            }
        }

        // Treat as direct content
        return Buffer.from(input)
    }

    /**
     * Create checkout session - Generate WeChat Pay Native payment QR code
     * Uses SDK's transactions_native method
     */
    async createCheckoutSession(request: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
        try {
            logger.info(`[WechatPay] Creating checkout session for product: ${request.productId}`)

            // Parse amount (string to number, convert to fen)
            const amountInYuan = parseFloat(request.amount)
            if (isNaN(amountInYuan) || amountInYuan <= 0) {
                throw new WechatPayError(`Invalid amount: ${request.amount}`)
            }

            const amountInFen = Math.round(amountInYuan * 100)
            //https://pay.weixin.qq.com/doc/v3/merchant/4012791877
            //【商户订单号】商户系统内部订单号，要求6-32个字符内，只能是数字、大小写字母_-|* 且在同一个商户号下唯一。
            const outTradeNo = request.orderNo
            // Build request params for SDK
            /***
             * time_expire 　选填   string(64)
                【支付结束时间】

                1、定义：支付结束时间是指用户能够完成该笔订单支付的最后时限，并非订单关闭的时间。超过此时间后，用户将无法对该笔订单进行支付。如商户需在超时后关闭订单，请调用关闭订单API接口。

                2、格式要求：支付结束时间需遵循rfc3339标准格式：yyyy-MM-DDTHH:mm:ss+TIMEZONE。yyyy-MM-DD 表示年月日；T 字符用于分隔日期和时间部分；HH:mm:ss 表示具体的时分秒；TIMEZONE 表示时区（例如，+08:00 对应东八区时间，即北京时间）。

                示例：2015-05-20T13:29:35+08:00 表示北京时间2015年5月20日13点29分35秒。

                3、若未指定支付结束时间，系统默认以下单时间为起始点计算时效；超过 7 天未支付的订单，无法再支付。

                4、注意事项：

                time_expire 参数仅在用户首次下单时可设置，且不允许后续修改，尝试修改将导致错误。

                若用户实际进行支付的时间超过了订单设置的支付结束时间，商户需使用新的商户订单号下单，生成新的订单供用户进行支付。若未超过支付结束时间，则可使用原参数重新请求下单接口，以获取当前订单最新的code_url 进行支付。

                支付结束时间不能早于下单时间后1分钟，若设置的支付结束时间早于该时间，系统将自动调整为下单时间后1分钟作为支付结束时间。

                传递的支付结束时间需在下单时间的90天以内，如超过90天，微信支付会自动将该时间调整为下单时间后的第90天。
             * 
             */
            //attach:商户数据包】商户在创建订单时可传入自定义数据包，该数据对用户不可见，用于存储订单相关的商户自定义信息，其总长度限制在128字符以内。支付成功后查询订单API和支付成功回调通知均会将此字段返回给商户，并且该字段还会体现在交易账单
            const params = {
                description: '购买积分',
                out_trade_no: outTradeNo,
                notify_url: this.notifyUrl,
                attach: JSON.stringify({
                    userId: request.userId,
                    productId: request.productId,
                    productType: request.productType
                }),
                amount: {
                    total: amountInFen,
                    currency: request?.currency || 'CNY'
                }

            }

            // Call SDK's transactions_native method
            const result = await this.client.transactions_native(params)
            //二维码链接】 此URL用于生成支付二维码，然后提供给用户扫码支付。code_url有效期为2小时，失效后需要重新请求该接口以获取新的code_url。
            //注意：code_url并非固定值，使用时按照URL格式转成二维码即可。
            if (result.status !== 200 || !result.code_url) {
                logger.error(`[WechatPay] API Error:`, result)
                throw new WechatPayError(
                    'Failed to create payment order',
                    result.status,
                    result
                )
            }

            logger.info(`[WechatPay] Payment QR code created: ${result.code_url.substring(0, 50)}...`)
            //此URL用于生成支付二维码，然后提供给用户扫码支付。code_url有效期为2小时，失效后需要重新请求该接口以获取新的code_url。
            return {

                checkoutUrl: result.code_url
            }
        } catch (error: any) {
            logger.error(`[WechatPay] Error creating checkout session:`, error)
            if (error instanceof WechatPayError) {
                throw error
            }
            throw new WechatPayError(
                error.message || 'Failed to create checkout session',
                error.statusCode,
                error.responseData
            )
        }
    }

    /**
     * Check order payment status
     * Uses WeChat Pay SDK's query method to query order status
     */
    async checkOrderStatus(request: OrderStatusCheckRequest): Promise<OrderStatusCheckResponse> {
        try {
            const { orderId } = request

            // Use SDK's query method (order query by out_trade_no)
            const result = await this.client.query({
                out_trade_no: orderId

            })

            // WeChat Pay query response structure:
            // {
            //   status: 200,
            //   data: {
            //     transaction_id: "微信支付订单号",
            //     trade_state: "SUCCESS" | "REFUND" | "NOTPAY" | "CLOSED" | "REVOKED" | "USERPAYING" | "PAYERROR"
            //   }
            // }
            //
            if (result.status !== 200) {
                logger.warn(`[WechatPay] Query failed for order ${orderId}, status: ${result.status}`)
                return { thirdBillNo: '', paid: false }
            }

            // Check if trade is successful
            // SUCCESS: 支付成功
            const tradeState = result.data?.trade_state
            const thirdBillNo = result.data?.transaction_id || ''
            const isPaid = tradeState === 'SUCCESS'

            logger.info(`[WechatPay] Order ${orderId} trade_state: ${tradeState}, paid: ${isPaid}`)
            return { thirdBillNo, paid: isPaid }
        } catch (error: any) {
            logger.error(`[WechatPay] Error checking order status:`, error)
            // Return false on error instead of throwing - order not found = not paid
            return { thirdBillNo: '', paid: false }
        }
    }

    /**
     * Cancel subscription - NOT SUPPORTED for WeChat Pay Native (one-time payment only)
     */
    async cancelSubscription(
        subscriptionId: string,
        cancelAtPeriodEnd: boolean = true
    ): Promise<SubscriptionCancelResponse> {
        throw new WechatPayError('Subscription operations are not supported for WeChat Pay Native payment provider')
    }

    /**
     * Upgrade subscription - NOT SUPPORTED for WeChat Pay Native (one-time payment only)
     */
    async upgradeSubscription(
        subscriptionId: string,
        newProductId: string,
        prorationMode?: string
    ): Promise<SubscriptionUpgradeResponse> {
        throw new WechatPayError('Subscription operations are not supported for WeChat Pay Native payment provider')
    }

    /**
     * Reactivate subscription - NOT SUPPORTED for WeChat Pay Native (one-time payment only)
     */
    async reactivateSubscription(subscriptionId: string): Promise<void> {
        throw new WechatPayError('Subscription operations are not supported for WeChat Pay Native payment provider')
    }

    /**
     * Verify webhook signature using SDK's verifySign method
     */
    async verifyWebhookSignature(payload: Buffer | string, signature: string, ...paramsAr: any[]): Promise<boolean> {
        try {
            const [serial, nonce, timestamp] = paramsAr
            // Prepare verification parameters for SDK
            const params = {
                apiSecret: this.getApiV3Key(), // APIv3密钥
                body: payload, // 请求体 body
                signature: signature,
                serial: serial,
                nonce: nonce,
                timestamp: timestamp,
            }

            // Use SDK's verifySign method for signature verification
            const result = await this.client.verifySign(params)

            logger.info(`[WechatPay] Webhook signature verification result: ${result}`)
            return result
        } catch (error) {
            logger.error('[WechatPay] Webhook signature verification error:', error)
            return false
        }
    }

    /**
     * Parse and normalize webhook event
     * WeChat Pay notification format includes encrypted resource data
     */
    parseWebhookEvent(payload: Buffer | string, signature?: string, ...paramsAr: any[]): WebhookEvent {
        try {
            //payload:
            /*             {
                "id": "EV-2018022511223320873",
                "create_time": "2015-05-20T13:29:35+08:00",
                "resource_type": "encrypt-resource",
                "event_type": "TRANSACTION.SUCCESS",
                "summary": "支付成功",
                "resource": {
                    "original_type": "transaction",
                    "algorithm": "AEAD_AES_256_GCM",
                    "ciphertext": "",
                    "associated_data": "",
                    "nonce": ""
                }
            } */
            const payloadString = typeof payload === 'string' ? payload : payload.toString('utf-8')
            const playloadJson = JSON.parse(payloadString)
            //解密
            const decryptedData = this.client.decipher_gcm(playloadJson.resource.ciphertext, playloadJson.resource.associated_data, playloadJson.resource.nonce, this.getApiV3Key()) as any
            /* # 返回
            {
    "transaction_id":"1217752501201407033233368018",
    "amount":{
        "payer_total":100,
        "total":100,
        "currency":"CNY",
        "payer_currency":"CNY"
    },
    "mchid":"1230000109",
    "trade_state":"SUCCESS",
    "bank_type":"CMC",
    "promotion_detail":[
        {
            "amount":100,
            "wechatpay_contribute":0,
            "coupon_id":"109519",
            "scope":"GLOBAL",
            "merchant_contribute":0,
            "name":"单品惠-6",
            "other_contribute":0,
            "currency":"CNY",
            "stock_id":"931386",
            "goods_detail":[
                {
                    "goods_remark":"商品备注信息",
                    "quantity":1,
                    "discount_amount":1,
                    "goods_id":"M1006",
                    "unit_price":100
                },
                {
                    "goods_remark":"商品备注信息",
                    "quantity":1,
                    "discount_amount":1,
                    "goods_id":"M1006",
                    "unit_price":100
                }
            ]
        },
        {
            "amount":100,
            "wechatpay_contribute":0,
            "coupon_id":"109519",
            "scope":"GLOBAL",
            "merchant_contribute":0,
            "name":"单品惠-6",
            "other_contribute":0,
            "currency":"CNY",
            "stock_id":"931386",
            "goods_detail":[
                {
                    "goods_remark":"商品备注信息",
                    "quantity":1,
                    "discount_amount":1,
                    "goods_id":"M1006",
                    "unit_price":100
                },
                {
                    "goods_remark":"商品备注信息",
                    "quantity":1,
                    "discount_amount":1,
                    "goods_id":"M1006",
                    "unit_price":100
                }
            ]
        }
    ],
    "success_time":"2018-06-08T10:34:56+08:00",
    "payer":{
        "openid":"oUpF8uMuAJO_M2pxb1Q9zNjWeS6o"
    },
    "out_trade_no":"1217752501201407033233368018",
    "appid":"wxd678efh567hg6787",
    "trade_state_desc":"支付成功",
    "trade_type":"APP",
    "attach":"自定义数据",
    "scene_info":{
        "device_id":"013467007045764"
    }
}
            */

            //normalized status:
            // wechat status: SUCCESS | REFUND | NOTPAY | CLOSED | REVOKED | USERPAYING | PAYERROR
            //payments status: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded'
            const normalizedStatus = this.normalizeStatus(decryptedData.trade_state)


            const attachData = decryptedData.attach
            const eventType = 'checkout.completed'
            const normalizedPayload: NormalizedWebhookPayload = {
                thirdBillNo: decryptedData.transaction_id,
                provider: 'wechatpay',
                userId: attachData.userId,
                productId: attachData.productId,
                productType: attachData.productType || 'credit_package',
                orderId: decryptedData.out_trade_no,
                amount: decryptedData.amount?.total ? decryptedData.amount.total / 100 : undefined,
                currency: decryptedData.amount?.currency || 'CNY',
                status: normalizedStatus
            }

            return {
                id: decryptedData.transaction_id || decryptedData.out_trade_no,
                type: eventType,
                provider: 'wechatpay',
                createdAt: new Date(),
                payload: normalizedPayload
            }
        } catch (error) {
            logger.error('[WechatPay] Failed to parse webhook payload:', error)
            throw new WechatPayError(
                `Invalid webhook payload: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Normalize WeChat Pay event type to standard event type
     */
    private normalizeEventType(eventType: string): string {
        const typeMap: Record<string, string> = {
            'TRANSACTION.SUCCESS': 'checkout.completed',
            'SUCCESS': 'checkout.completed',
            'REFUND': 'refund.completed',
            'PAYMENT_ERROR': 'checkout.failed'
        }
        return typeMap[eventType] || eventType
    }

    // //normalized status:
            // wechat status: SUCCESS | REFUND | NOTPAY | CLOSED | REVOKED | USERPAYING | PAYERROR
            //payments status: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded'
    private normalizeStatus(status: string): string {
        const statusMap: Record<string, string> = {
            'SUCCESS': 'succeeded',
            'REFUND': 'refunded',
            'NOTPAY': 'pending',
            'CLOSED': 'canceled',
            'REVOKED': 'canceled',
            'USERPAYING': 'pending',
            'PAYERROR': 'failed'
        }
        return statusMap[status] || status
    }



    /**
     * Get APIv3Key from environment (needed for webhook decryption)
     */
    private getApiV3Key(): string {
        return process.env.WECHATPAY_APIV3_KEY || ''
    }

    /**
     * Create WeChat Pay provider instance from environment
     * Supports both file paths and direct certificate content
     */
    static createFromEnv(): WechatPayProvider {
        const appid = process.env.WECHATPAY_APPID || ''
        const mchid = process.env.WECHATPAY_MCHID || ''
        const publicKeyInput = process.env.WECHATPAY_PUBLIC_KEY || ''
        const privateKeyInput = process.env.WECHATPAY_PRIVATE_KEY || ''

        if (!appid || !mchid || !publicKeyInput || !privateKeyInput) {
            throw new WechatPayError('Missing WeChat Pay configuration: WECHATPAY_APPID, WECHATPAY_MCHID, WECHATPAY_PUBLIC_KEY, and WECHATPAY_PRIVATE_KEY are required')
        }

        // Convert to Buffer (supports both file paths and direct content)
        const publicKey = this.readAsBuffer(publicKeyInput)
        const privateKey = this.readAsBuffer(privateKeyInput)

        return new WechatPayProvider({
            appid,
            mchid,
            publicKey,
            privateKey,
            notifyUrl: `${process.env.SITE_DOMAIN}/api/webhooks/wechatpay`
        })
    }
}
