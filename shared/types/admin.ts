export class AdminDashboardData {
  users!: {
    total: number
  }

  environment!: {
    NODE_ENV?: string
    NUXT_PUBLIC_API_BASE?: string
    APP_NAME?: string
    NUXT_PUBLIC_APP_URL?: string
    DATABASE_HOST?: string
    DATABASE_NAME?: string
    PORT?: string
    TZ?: string
  }

  tasks!: {
    creditTransactions: number
    payments: number
    subscriptions: number
    totalTasks: number
  }

  system!: {
    activeSubscriptions: number
    totalCredits: number
  }

  lastUpdated!: string
}

/**
 * Enable Provider - A payment provider with its product ID
 */
export interface EnableProvider {
  code: string
  productId: string
}

/**
 * Create Pricing Plan Data - For creating new pricing plans
 */
export class CreatePricingPlanData {
  name: string
  description?: string
  price: number
  currency: string
  interval: string
  features?: any[]
  creditsIncluded: number
  isActive: 'active' | 'inactive'
  sortOrder: number
  enableProviders: EnableProvider[]

  constructor(data: Partial<CreatePricingPlanData> = {}) {
    this.name = data.name ?? ''
    this.description = data.description
    this.price = data.price ?? 1
    this.currency = data.currency ?? 'USD'
    this.interval = data.interval ?? 'monthly'
    this.features = data.features
    this.creditsIncluded = data.creditsIncluded ?? 0
    this.isActive = data.isActive ?? 'active'
    this.sortOrder = data.sortOrder ?? 0
    this.enableProviders = data.enableProviders ?? []
  }
}

/**
 * Update Pricing Plan Data - For updating existing pricing plans
 */
export class UpdatePricingPlanData {
  name?: string
  description?: string
  price?: string
  currency?: string
  interval?: string
  features?: any[]
  creditsIncluded?: number
  isActive?: 'active' | 'inactive'
  sortOrder?: number
  enableProviders?: EnableProvider[]

  constructor(data: Partial<UpdatePricingPlanData> = {}) {
    this.name = data.name
    this.description = data.description
    this.price = data.price
    this.currency = data.currency
    this.interval = data.interval
    this.features = data.features
    this.creditsIncluded = data.creditsIncluded
    this.isActive = data.isActive
    this.sortOrder = data.sortOrder
    this.enableProviders = data.enableProviders
  }
}

/**
 * Create Credit Package Data - For creating new credit packages
 */
export class CreateCreditPackageData {
  name: string
  credits: number
  price: string
  currency: string
  isActive: 'active' | 'inactive'
  sortOrder: number
  enableProviders: EnableProvider[]

  constructor(data: Partial<CreateCreditPackageData> = {}) {
    this.name = data.name ?? ''
    this.credits = data.credits ?? 0
    this.price = data.price ?? '0'
    this.currency = data.currency ?? 'USD'
    this.isActive = data.isActive ?? 'active'
    this.sortOrder = data.sortOrder ?? 0
    this.enableProviders = data.enableProviders ?? []
  }
}

/**
 * Update Credit Package Data - For updating existing credit packages
 */
export class UpdateCreditPackageData {
  name?: string
  credits?: number
  price?: string
  currency?: string
  isActive?: 'active' | 'inactive'
  sortOrder?: number
  enableProviders?: EnableProvider[]

  constructor(data: Partial<UpdateCreditPackageData> = {}) {
    this.name = data.name
    this.credits = data.credits
    this.price = data.price
    this.currency = data.currency
    this.isActive = data.isActive
    this.sortOrder = data.sortOrder
    this.enableProviders = data.enableProviders
  }
}

