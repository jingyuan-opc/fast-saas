
// ==================== Pricing Plans ====================

/**
 * Pricing Plan - Core plan definition
 */
export class PricingPlan {
  id: number
  name: string
  description: string | null
  price: string
  currency: string
  interval: string
  features: any[] | null
  creditsIncluded: number
  isActive: 'active' | 'inactive'
  sortOrder: number
  enableProviders: Array<{ code: string; productId: string }>
  createdAt: Date | null
  updatedAt: Date | null

  constructor(data: Partial<PricingPlan> = {}) {
    this.id = data.id ?? 0
    this.name = data.name ?? ''
    this.description = data.description ?? null
    this.price = data.price ?? '0'
    this.currency = data.currency ?? 'USD'
    this.interval = data.interval ?? 'monthly'
    this.features = data.features ?? null
    this.creditsIncluded = data.creditsIncluded ?? 0
    this.isActive = data.isActive ?? 'active'
    this.sortOrder = data.sortOrder ?? 0
    this.enableProviders = data.enableProviders ?? []
    this.createdAt = data.createdAt ?? null
    this.updatedAt = data.updatedAt ?? null
  }
}



// ==================== Credit Packages ====================

/**
 * Credit Package - Prepaid credit bundles
 */
export class CreditPackage {
  id: number
  name: string
  credits: number
  price: string
  currency: string
  isActive: 'active' | 'inactive'
  sortOrder: number
  enableProviders: Array<{ code: string; productId: string }>
  createdAt: Date | null
  updatedAt: Date | null

  constructor(data: Partial<CreditPackage> = {}) {
    this.id = data.id ?? 0
    this.name = data.name ?? ''
    this.credits = data.credits ?? 0
    this.price = data.price ?? '0'
    this.currency = data.currency ?? 'USD'
    this.isActive = data.isActive ?? 'active'
    this.sortOrder = data.sortOrder ?? 0
    this.enableProviders = data.enableProviders ?? []
    this.createdAt = data.createdAt ?? null
    this.updatedAt = data.updatedAt ?? null
  }
}


// ==================== API Responses ====================

/**
 * Current Subscription API Response
 * Contains subscription data with plan details for the frontend
 */
export class CurrentSubscriptionResponse {
  id: number
  userId: number
  planId: number
  status: 'active' | 'canceled' | 'past_due' | 'unpaid'
  currentPeriodStart?: Date
  currentPeriodEnd?: Date
  nextBillingDate?: Date
  cancelAtPeriodEnd: 'yes' | 'no'
  canceledAt?: Date
  provider: 'creem' | 'stripe'
  subscriptionId?: string
  creditsUsed?: number
  usagePercentage?: number

  plan: {
    id: number
    name: string
    description: string
    price: string
    currency: string
    interval: string
    features: string[] | any
    creditsIncluded: number
  }

  constructor(data: Partial<CurrentSubscriptionResponse> = {}) {
    this.id = data.id ?? 0
    this.userId = data.userId ?? 0
    this.planId = data.planId ?? 0
    this.status = data.status ?? 'active'
    this.currentPeriodStart = data.currentPeriodStart
    this.currentPeriodEnd = data.currentPeriodEnd
    if (data.nextBillingDate !== undefined) this.nextBillingDate = data.nextBillingDate
    this.cancelAtPeriodEnd = data.cancelAtPeriodEnd ?? 'no'
    if (data.canceledAt !== undefined) this.canceledAt = data.canceledAt
    this.provider = data.provider ?? 'creem'
    if (data.subscriptionId !== undefined) this.subscriptionId = data.subscriptionId

    if (data.creditsUsed !== undefined) this.creditsUsed = data.creditsUsed
    if (data.usagePercentage !== undefined) this.usagePercentage = data.usagePercentage
    this.plan = data.plan ?? {
      id: 0,
      name: '',
      description: '',
      price: '',
      currency: 'USD',
      interval: '',
      features: [],
      creditsIncluded: 0
    }
  }
}

/**
 * Pricing Plans API Response
 */
export class PricingPlansResponse {
  plans: PricingPlan[]

  constructor(data: Partial<PricingPlansResponse> = {}) {
    this.plans = data.plans ?? []
  }
}

/**
 * Credit Packages API Response
 */
export class CreditPackagesResponse {
  packages: CreditPackage[]

  constructor(data: Partial<CreditPackagesResponse> = {}) {
    this.packages = data.packages ?? []
  }
}



/**
 * Checkout Session Response
 */
export class CheckoutResponse {
  checkoutUrl: string
  sessionId: string
  provider?: string    // Payment provider used: 'creem' | 'stripe' | 'alipay' | 'wechatpay'
  plat?: string        // Platform identifier: 'pc' | 'h5' | 'mobile'
  orderNo?: string     // Order number for tracking

  constructor() {
    this.checkoutUrl = ''
    this.sessionId = ''
  }
}

/**
 * Create Subscription Checkout Request
 */
export interface CreateSubscriptionCheckoutRequest {
  planId: number
  provider: string    // Payment provider: 'creem' | 'stripe' | 'alipay' | 'wechatpay'
  plat?: string        // Platform identifier: 'pc' | 'h5' | 'mobile'

}

/**
 * Create Credit Checkout Request
 */
export interface CreateCreditCheckoutRequest {
  packageId: number
  provider: string    // Payment provider: 'creem' | 'stripe' | 'alipay' | 'wechatpay'
  plat?: string        // Platform identifier: 'pc' | 'h5' | 'mobile'

}

// ==================== Credit System ====================

/**
 * User Credit Account - Complete account information
 */
export class CreditAccount {
  id: number
  userId: number
  totalBalance: number
  purchasedBalance: number
  subscriptionBalance: number
  totalEarned: number
  totalSpent: number
  lastEarnedAt?: Date
  lastSpentAt?: Date
  createdAt?: Date
  updatedAt?: Date

  constructor() {
    this.id = 0
    this.userId = 0
    this.totalBalance = 0
    this.purchasedBalance = 0
    this.subscriptionBalance = 0
    this.totalEarned = 0
    this.totalSpent = 0
    this.lastEarnedAt = new Date()
    this.lastSpentAt = new Date()
    this.createdAt = new Date()
    this.updatedAt = new Date()
  }
}

/**
 * Credit Transaction - Individual transaction record
 */
export class CreditTransaction {
  id?: number
  userId?: number
  accountId?: number
  type?: string
  source?: string
  amount?: number
  description?: string | null

  expiresAt?: Date
  createdAt?: Date


}

/**
 * Credit Account Response
 */
export class CreditAccountResponse {
  account: CreditAccount

  constructor(data: Partial<CreditAccountResponse> = {}) {
    this.account = data.account ?? new CreditAccount()
  }
}

// ==================== Billing History ====================

/**
 * Billing History Item
 */
export class BillingHistoryItem {
  id?: number
  createdAt?: Date
  note?: string
  amount?: string
  status?: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded'
  provider?: string
  orderNo?: string
  currency?: string
}

// ==================== Payment Status ====================

/**
 * Payment Status Response - 用于轮询订单状态
 */
export interface PaymentStatusResponse {
  status: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded'
  paid: boolean         // 是否已支付成功
  productType: string  // 产品类型

}

