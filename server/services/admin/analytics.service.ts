import { db } from '~~/server/database/client'
import { users, aiSessions, payments } from '~~/server/database/schema/schema'
import { gte, lt, and, sql } from 'drizzle-orm'
import { AnalyticsData, TrendDataPoint, AiSessionTrendDataPoint } from '~~/shared/types/analytics'
import { ValidateError } from '~~/server/utils/error'

export class AnalyticsService {

  private getDateRange(timeRange: string, startDate?: string, endDate?: string): { start: Date; end: Date } {
    const end = new Date()
    end.setHours(23, 59, 59, 999)
    
    let start: Date

    if (timeRange === 'custom' && startDate && endDate) {
      start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      const customEnd = new Date(endDate)
      customEnd.setHours(23, 59, 59, 999)
      return { start, end: customEnd }
    }

    start = new Date()
    start.setHours(0, 0, 0, 0)

    switch (timeRange) {
      case '7d':
        start.setDate(start.getDate() - 6)
        break
      case '30d':
        start.setDate(start.getDate() - 29)
        break
      case '90d':
        start.setDate(start.getDate() - 89)
        break
      default:
        start.setDate(start.getDate() - 29)
    }

    return { start, end }
  }

  private getDateFormat(granularity: string): string {
    return granularity === 'monthly' ? '%Y-%m' : '%Y-%m-%d'
  }

  async getUsersTrend(timeRange: string, startDate?: string, endDate?: string, granularity: string = 'daily'): Promise<TrendDataPoint[]> {
    const { start, end } = this.getDateRange(timeRange, startDate, endDate)
    const dateFormat = this.getDateFormat(granularity)

    const result = await db
      .select({
        date: sql<string>`DATE_FORMAT(${users.createdAt}, ${dateFormat}) df`,
        count: sql<number>`count(*)`
      })
      .from(users)
      .where(
        and(
          gte(users.createdAt, start),
          lt(users.createdAt, end)
        )
      )
      .groupBy(sql`DATE_FORMAT(${users.createdAt}, ${dateFormat})`)
      .orderBy(sql`df`)

    return result.map(row => new TrendDataPoint({
      date: row.date,
      count: row.count
    }))
  }

  async getAiSessionsTrend(timeRange: string, startDate?: string, endDate?: string, granularity: string = 'daily'): Promise<AiSessionTrendDataPoint[]> {
    const { start, end } = this.getDateRange(timeRange, startDate, endDate)
    const dateFormat = this.getDateFormat(granularity)

    const result = await db
      .select({
        date: sql<string>`DATE_FORMAT(${aiSessions.createdAt}, ${dateFormat})`,
        taskType: aiSessions.taskType,
        count: sql<number>`count(*)`
      })
      .from(aiSessions)
      .where(
        and(
          gte(aiSessions.createdAt, start),
          lt(aiSessions.createdAt, end)
        )
      )
      .groupBy(
        sql`DATE_FORMAT(${aiSessions.createdAt}, ${dateFormat})`,
        aiSessions.taskType
      )
     

    return result.map(row => new AiSessionTrendDataPoint({
      date: row.date,
      taskType: row.taskType,
      count: row.count
    }))
  }

  async getPaymentsTrend(timeRange: string, startDate?: string, endDate?: string, granularity: string = 'daily'): Promise<TrendDataPoint[]> {
    const { start, end } = this.getDateRange(timeRange, startDate, endDate)
    const dateFormat = this.getDateFormat(granularity)

    const result = await db
      .select({
        date: sql<string>`DATE_FORMAT(${payments.createdAt}, ${dateFormat}) df`,
        count: sql<number>`count(*)`
      })
      .from(payments)
      .where(
        and(
          gte(payments.createdAt, start),
          lt(payments.createdAt, end),
          sql`${payments.status} = 'succeeded'`
        )
      )
      .groupBy(sql`DATE_FORMAT(${payments.createdAt}, ${dateFormat})`)
      .orderBy(sql`df`)

    return result.map(row => new TrendDataPoint({
      date: row.date,
      count: row.count
    }))
  }

  async getAnalyticsData(timeRange: string, startDate?: string, endDate?: string, granularity: string = 'daily'): Promise<AnalyticsData> {
    if (!['7d', '30d', '90d', 'custom'].includes(timeRange)) {
      throw new ValidateError('Invalid time range')
    }

    if (timeRange === 'custom' && (!startDate || !endDate)) {
      throw new ValidateError('Start date and end date are required for custom time range')
    }

    if (!['daily', 'monthly'].includes(granularity)) {
      throw new ValidateError('Invalid granularity')
    }

    const [usersTrend, aiSessionsTrend, paymentsTrend] = await Promise.all([
      this.getUsersTrend(timeRange, startDate, endDate, granularity),
      this.getAiSessionsTrend(timeRange, startDate, endDate, granularity),
      this.getPaymentsTrend(timeRange, startDate, endDate, granularity)
    ])

    return new AnalyticsData({
      users: usersTrend,
      aiSessions: aiSessionsTrend,
      payments: paymentsTrend
    })
  }
}

export const analyticsService = new AnalyticsService()

export default analyticsService
