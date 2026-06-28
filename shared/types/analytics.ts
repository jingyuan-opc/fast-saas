export class AnalyticsQuery {
  timeRange: '7d' | '30d' | '90d' | 'custom'
  startDate?: string
  endDate?: string
  granularity: 'daily' | 'monthly'

  constructor(data: Partial<AnalyticsQuery> = {}) {
    this.timeRange = data.timeRange ?? '30d'
    this.startDate = data.startDate
    this.endDate = data.endDate
    this.granularity = data.granularity ?? 'daily'
  }
}

export class TrendDataPoint {
  date: string
  count: number

  constructor(data: Partial<TrendDataPoint> = {}) {
    this.date = data.date ?? ''
    this.count = data.count ?? 0
  }
}

export class AiSessionTrendDataPoint extends TrendDataPoint {
  taskType: string

  constructor(data: Partial<AiSessionTrendDataPoint> = {}) {
    super(data)
    this.taskType = data.taskType ?? ''
  }
}

export class AnalyticsData {
  users: TrendDataPoint[]
  aiSessions: AiSessionTrendDataPoint[]
  payments: TrendDataPoint[]

  constructor(data: Partial<AnalyticsData> = {}) {
    this.users = data.users ?? []
    this.aiSessions = data.aiSessions ?? []
    this.payments = data.payments ?? []
  }
}
