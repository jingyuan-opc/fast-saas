/**
 * Payment Provider Constants
 * Shared across admin pages and checkout for consistency
 */

/**
 * Payment Provider Info
 */
export interface PaymentProviderInfo {
  code: string

  nameEn: string  // English name
  nameZh: string  // Chinese name
  needProductId: boolean
  icon: string    // Icon name for UI
}

/**
 * All available payment providers
 */
export const ALL_PAYMENT_PROVIDERS: PaymentProviderInfo[] = [
  {
    code: 'creem',

    nameEn: 'Creem',
    nameZh: 'Creem',
    needProductId: true,
    icon: 'lucide:credit-card'
  },
  {
    code: 'stripe',

    nameEn: 'Stripe',
    nameZh: 'Stripe',
    needProductId: true,
    icon: 'lucide:credit-card'
  },
  {
    code: 'alipay',

    nameEn: 'Alipay',
    nameZh: '支付宝',
    needProductId: false,
    icon: 'ri:alipay-fill'
  },
  {
    code: 'wechatpay',
  
    nameEn: 'WeChat Pay',
    nameZh: '微信支付',
    needProductId: false,
    icon: 'ri:wechat-pay-fill'
  }
]

/**
 * Get provider info by code
 */
export function getProviderInfo(code: string): PaymentProviderInfo | undefined {
  return ALL_PAYMENT_PROVIDERS.find(p => p.code === code)
}

/**
 * Get provider display name
 */
export function getProviderName(code: string, locale: 'en' | 'zh' = 'en'): string {
  const provider = getProviderInfo(code)
  if (!provider) return code
  return locale === 'zh' ? provider.nameZh : provider.nameEn
}

/**
 * Get provider icon
 */
export function getProviderIcon(code: string): string {
  const provider = getProviderInfo(code)
  return provider?.icon || 'lucide:credit-card'
}

/**
 * Check if provider requires product ID
 */
export function providerNeedsProductId(code: string): boolean {
  const provider = getProviderInfo(code)
  return provider?.needProductId ?? false
}
