/**
 * 管理员积分包服务
 * 提供积分包的增删改查和状态管理功能
 */

import { db } from '~~/server/database/client'
import { creditPackages } from '~~/server/database/schema/schema'
import { eq, and, sql } from 'drizzle-orm'
import { createFrom } from '~~/server/utils/object'
import type { CreditPackage } from '@@/shared/types/billing'
import { CreditPackage as CreditPackageClass } from '@@/shared/types/billing'
import { logger } from '~~/server/utils/logger'

/**
 * 管理员积分包服务类
 */
export class AdminCreditPackageService {
  /**
   * 获取积分包列表
   */
  async getCreditPackages(params: any = {}): Promise<CreditPackage[]> {
    // 构建查询条件
    const conditions = []

    // 添加状态筛选
    if (params.isActive) {
      conditions.push(eq(creditPackages.isActive, params.isActive))
    }

    // 添加关键词筛选
    if (params.keyword) {
      conditions.push(sql`${creditPackages.name} LIKE ${`%${params.keyword}%`}`)
    }

    // 执行查询
    const packages = await db
      .select()
      .from(creditPackages)
      .where(and(...conditions))
      .orderBy(creditPackages.sortOrder)

    // 转换为共享类型
    return packages.map(pkg => createFrom(CreditPackageClass, pkg))
  }

  /**
   * 根据ID获取积分包
   */
  async getCreditPackageById(id: number): Promise<CreditPackage | null> {
    const result = await db
      .select()
      .from(creditPackages)
      .where(eq(creditPackages.id, id))
      .limit(1)

    if (result.length === 0) {
      return null
    }

    return createFrom(CreditPackageClass, result[0])
  }

  /**
   * 创建积分包
   */
  async createCreditPackage(data: any): Promise<void> {
    // 执行事务
    await db.transaction(async (tx) => {
      await tx
        .insert(creditPackages)
        .values({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        })
    })
  }

  /**
   * 更新积分包
   */
  async updateCreditPackage(id: number, data: any){
    // 执行事务
     await db.transaction(async (tx) => {
       await tx
        .update(creditPackages)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(creditPackages.id, id))
  
    })


  }

  /**
   * 切换积分包状态
   */
  async toggleCreditPackageStatus(id: number, status: 'active' | 'inactive'): Promise<void> {
     this.updateCreditPackage(id, { isActive: status })
  }

  /**
   * 删除积分包
   */
  async deleteCreditPackage(id: number): Promise<void> {
    // 执行事务
    await db.transaction(async (tx) => {
      await tx
        .delete(creditPackages)
        .where(eq(creditPackages.id, id)) 
    })

  }
}

// 导出服务实例
export const adminCreditPackageService = new AdminCreditPackageService()
