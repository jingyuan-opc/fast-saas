/**
 * 通用分页服务
 */

import { PaginationParams} from '@@/shared/types/page';
import { PaginationInfo, PaginatedResult } from '@@/shared/types/page'

/**
 * 创建分页信息
 */
export function createPaginationInfo(
  page: number,
  size: number,
  totalCount: number
): PaginationInfo {
  const totalPages = Math.ceil(totalCount / size)
  const startIndex = (page - 1) * size
  const endIndex = Math.min(startIndex + size, totalCount)

  return new PaginationInfo({
    page,
    size,
    totalCount,
    totalPages,
    startIndex: startIndex + 1, // 转换为1基索引
    endIndex
  })
}

/**
 * 通用分页查询方法
 * 
 * @param params 分页参数
 * @param queryBuilder 查询构建器函数，接收 offset 和 limit 参数
 * @param countBuilder 计数查询构建器函数
 * @returns 分页结果
 */
export async function paginateQuery<T>(
  params: PaginationParams,
  queryBuilder: (offset: number, limit: number) => Promise<T[]>,
  countBuilder: () => Promise<number>
): Promise<PaginatedResult<T>> {
  // 验证分页参数
  const page = Math.max(1, params.page)
  const size = Math.min(Math.max(1, params.size), 100) // 限制每页最多100条

  // 获取总数
  const totalCount = await countBuilder()

  // 计算分页信息
  const pagination = createPaginationInfo(page, size, totalCount)

  // 如果没有数据或页码超出范围，返回空结果
  if (!totalCount || totalCount === 0 || page > pagination.totalPages) {
    return new PaginatedResult<T>({
      items: [],
      pagination
    })
  }

  // 计算偏移量
  const { offset } = createPagination(new PaginationParams({ page, size }))

  // 执行查询
  const items = await queryBuilder(offset, size)

  return new PaginatedResult<T>({
    items,
    pagination
  })
}


function createPagination(params: PaginationParams): { offset: number; limit: number } {
  const page = Math.max(1, params.page || 1)
  const limit = Math.min(Math.max(1, params.size || 20), 100) // Max 100 items per page

  return {
    offset: (page - 1) * limit,
    limit,
  }
}

/**
 * 简化版分页查询方法，适用于简单的表查询
 * 
 * @param db 数据库实例
 * @param table 表引用
 * @param params 分页参数
 * @param whereCondition 可选的查询条件
 * @param orderBy 可选的排序条件
 * @returns 分页结果
 */
export async function simplePaginate<T>(
  db: any,
  table: any,
  params: PaginationParams,
  whereCondition: any = {},
  orderBy: any = {}
): Promise<PaginatedResult<T>> {
  // 验证分页参数
  const page = Math.max(1, params.page)
  const size = Math.min(Math.max(1, params.size), 100) // 限制每页最多100条

  // 计算偏移量
  const { offset, limit } = createPagination(new PaginationParams({ page, size }))

  // 获取总数
  const totalCountResult = await db.select({ count: table.id }).from(table).where(whereCondition)
  const totalCount = totalCountResult.length

  // 计算分页信息
  const pagination = createPaginationInfo(page, size, totalCount)

  // 如果没有数据或页码超出范围，返回空结果
  if (totalCount === 0 || page > pagination.totalPages) {
    return new PaginatedResult<T>({
      items: [],
      pagination
    })
  }

  // 执行查询
  const items = await db
    .select()
    .from(table)
    .where(whereCondition)
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset)

  return new PaginatedResult<T>({
    items,
    pagination
  })
}