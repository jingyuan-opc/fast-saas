/**
 * 管理员定价计划服务
 * 提供定价计划的增删改查和状态管理功能
 */

import { db } from '~~/server/database/client'
import { pricingPlans } from '~~/server/database/schema/schema'
import { eq, and, sql } from 'drizzle-orm'
import { createFrom } from '~~/server/utils/object'
import type { PricingPlan } from '@@/shared/types/billing'
import { PricingPlan as PricingPlanClass } from '@@/shared/types/billing'
import { logger } from '~~/server/utils/logger'

/**
 * 管理员定价计划服务类
 */
export class AdminPricingPlanService {
  /**
   * 获取定价计划列表
   */
  async getPricingPlans(params: any = {}): Promise<PricingPlan[]> {
    // 构建查询条件
    const conditions = []

    // 添加状态筛选
    if (params.isActive) {
      conditions.push(eq(pricingPlans.isActive, params.isActive))
    }

    // 添加关键词筛选
    if (params.keyword) {
      conditions.push(sql`${pricingPlans.name} LIKE ${`%${params.keyword}%`}`)
    }

    // 执行查询
    const plans = await db
      .select()
      .from(pricingPlans)
      .where(and(...conditions))
      .orderBy(pricingPlans.sortOrder)

    // 转换为共享类型
    return plans.map(plan => createFrom(PricingPlanClass, plan))
  }

  /**
   * 根据ID获取定价计划
   */
  async getPricingPlanById(id: number): Promise<PricingPlan | null> {
    const result = await db
      .select()
      .from(pricingPlans)
      .where(eq(pricingPlans.id, id))
      .limit(1)

    if (result.length === 0) {
      return null
    }

    return createFrom(PricingPlanClass, result[0])
  }

  /**
   * 创建定价计划
   */
  async createPricingPlan(data: any): Promise<void> {
    // 执行事务
    await db.transaction(async (tx) => {
      await tx
        .insert(pricingPlans)
        .values({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        })

    })

  }

  /**
   * 更新定价计划
   */
  async updatePricingPlan(id: number, data: any) {
    // 执行事务
    await db.transaction(async (tx) => {
      await tx
        .update(pricingPlans)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(pricingPlans.id, id))

    })


  }

  /**
   * 切换定价计划状态
   */
  async togglePricingPlanStatus(id: number, status: 'active' | 'inactive'): Promise<void> {
    this.updatePricingPlan(id, { isActive: status })
  }

  /**
   * 删除定价计划
   */
  async deletePricingPlan(id: number): Promise<boolean> {
    // 执行事务
    await db.transaction(async (tx) => {
      await tx
        .delete(pricingPlans)
        .where(eq(pricingPlans.id, id))
    })
  }
}

// 导出服务实例
export const adminPricingPlanService = new AdminPricingPlanService()
