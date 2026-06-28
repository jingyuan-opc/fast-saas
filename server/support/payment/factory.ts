/**
 * Payment Provider Factory
 * Creates and manages payment provider instances
 */

import { logger } from '@@/server/utils/logger'
import type { PaymentProvider } from './types'
import { CreemProvider } from './providers/creem'
import { StripeProvider } from './providers/stripe'
import { AlipayProvider } from './providers/alipay'
import { WechatPayProvider } from './providers/wechatpay'

export type ProviderType = 'creem' | 'stripe' | 'alipay' | 'wechatpay'

/**
 * Payment provider factory
 */
export class PaymentFactory {
    private static providers: Map<ProviderType, PaymentProvider> = new Map()

    /**
     * Get payment provider instance
     */
    static getProvider(type?: ProviderType): PaymentProvider {
      
        // Use environment variable or default to creem
        const providerType = type || 'creem'

        // Return cached instance if available
        if (this.providers.has(providerType)) {
            return this.providers.get(providerType)!
        }

        // Create new instance
        let provider: PaymentProvider

        switch (providerType) {
            case 'creem':
                provider = CreemProvider.createFromEnv()
                break
            case 'stripe':
                provider = StripeProvider.createFromEnv()
                break
            case 'alipay':
                provider = AlipayProvider.createFromEnv()
                break
            case 'wechatpay':
                provider = WechatPayProvider.createFromEnv()
                break
            default:
                throw new Error(`Unsupported payment provider: ${providerType}`)
        }

        // Cache the instance
        this.providers.set(providerType, provider)
        logger.warn(`[PaymentFactory] Initialized ${providerType} provider`)
        return provider
    }

    /**
     * Get provider by name (for webhook handling)
     */
    static getProviderByName(name: string): PaymentProvider {
        if (name !== 'creem' && name !== 'stripe' && name !== 'alipay' && name !== 'wechatpay') {
            throw new Error(`Unknown payment provider: ${name}`)
        }
        return this.getProvider(name)
    }

    /**
     * Clear cached providers (useful for testing)
     */
    static clearCache(): void {
        this.providers.clear()
    }
}

/**
 * Get the default payment provider
 */
export function getPaymentProvider(type?: ProviderType): PaymentProvider {
    return PaymentFactory.getProvider(type)
}
