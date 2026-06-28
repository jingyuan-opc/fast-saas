/**
 * 管理员模板分类管理服务
 * 提供完整的分类CRUD操作
 */

import { db } from '~~/server/database/client'
import { templateCategories, templates } from '~~/server/database/schema/biz.schema'
import { eq, desc, asc, count, and, sql } from 'drizzle-orm'

// 分类查询参数接口
interface CategoryQueryParams {
  status?: 'enabled' | 'disabled'
}

// 创建分类参数接口
interface CreateCategoryParams {
  nameZh: string
  nameEn: string
  sortOrder: number
  status: 'enabled' | 'disabled'
}

// 更新分类参数接口
interface UpdateCategoryParams {
  nameZh?: string
  nameEn?: string
  sortOrder?: number
  status?: 'enabled' | 'disabled'
}

/**
 * 管理员分类服务类
 */
export class AdminCategoryService {
  /**
   * 获取分类列表
   */
  async getCategories(params: CategoryQueryParams = {}): Promise<any[]> {
    const { status } = params

    // 构建查询条件
    const conditions = []
    if (status) {
      conditions.push(eq(templateCategories.status, status))
    }

    // 查询分类列表，包含模板数量统计
    const result = await db
      .select({
        id: templateCategories.id,
        nameZh: templateCategories.nameZh,
        nameEn: templateCategories.nameEn,
        sortOrder: templateCategories.sortOrder,
        status: templateCategories.status,
  
        templateCount: count(templates.id)
      })
      .from(templateCategories)
      .leftJoin(templates, eq(templateCategories.id, templates.categoryId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(templateCategories.id)
      .orderBy(asc(templateCategories.sortOrder), asc(templateCategories.id))

    return result
  }

  /**
   * 根据ID获取分类详情
   */
  async getCategoryById(id: number): Promise<any> {
    const result = await db
      .select({
        id: templateCategories.id,
        nameZh: templateCategories.nameZh,
        nameEn: templateCategories.nameEn,
        sortOrder: templateCategories.sortOrder,
        status: templateCategories.status,
        createdAt: templateCategories.createdAt,
        updatedAt: templateCategories.updatedAt,
        templateCount: count(templates.id)
      })
      .from(templateCategories)
      .leftJoin(templates, eq(templateCategories.id, templates.categoryId))
      .where(eq(templateCategories.id, id))
      .groupBy(templateCategories.id)
      .limit(1)

    if (!result || result.length === 0) {
      throw new Error('分类不存在')
    }

    return result[0]
  }

  /**
   * 创建新分类
   */
  async createCategory(params: CreateCategoryParams): Promise<any> {
    const { nameZh, nameEn, sortOrder, status } = params

    // 检查分类名称是否重复
    const existingCategory = await db
      .select({ id: templateCategories.id })
      .from(templateCategories)
      .where(
        eq(templateCategories.nameZh, nameZh)
      )
      .limit(1)

    if (existingCategory && existingCategory.length > 0) {
      throw new Error('中文名称已存在')
    }

    // 创建分类
    const result = await db
      .insert(templateCategories)
      .values({
        nameZh,
        nameEn,
        sortOrder,
        status,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .$returningId()

    // 返回创建的分类详情
    return this.getCategoryById(result[0].id)
  }

  /**
   * 更新分类
   */
  async updateCategory(id: number, params: UpdateCategoryParams): Promise<void> {
  

    // 如果更新了名称，检查名称是否重复
    if (params.nameZh) {
      const duplicateCategory = await db
        .select({ id: templateCategories.id })
        .from(templateCategories)
        .where(
          and(
            eq(templateCategories.nameZh, params.nameZh),
            // 排除当前分类
            sql`${templateCategories.id} != ${id}`
          )
        )
        .limit(1)

      if (duplicateCategory && duplicateCategory.length > 0) {
        throw new Error('中文名称已存在')
      }
    }

    // 更新分类
    await db
      .update(templateCategories)
      .set({
        ...params,
        updatedAt: new Date()
      })
      .where(eq(templateCategories.id, id))


  }

  /**
   * 删除分类
   */
  async deleteCategory(id: number): Promise<void> {
   
    // 检查分类下是否有关联的模板
    const templateCount = await db
      .select({ count: count() })
      .from(templates)
      .where(eq(templates.categoryId, id))

    if (templateCount[0]?.count > 0) {
      throw new Error('该分类下存在模板，无法删除')
    }

    // 删除分类
    await db
      .delete(templateCategories)
      .where(eq(templateCategories.id, id))
  }
}

/**
 * 导出服务实例
 */
export const adminCategoryService = new AdminCategoryService()
export default adminCategoryService