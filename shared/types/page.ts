/**
 * 通用分页类型定义
 */

/**
 * 分页参数
 */
export class PaginationParams {
  page: number
  size: number

  constructor(data: Partial<PaginationParams> = {}) {
    this.page = data.page ?? 1
    this.size = data.size ?? 10
  }

  /**
   * 获取偏移量
   */
  get offset(): number {
    return (this.page - 1) * this.size
  }
}

/**
 * 分页信息
 */
export class PaginationInfo {
  page: number
  size: number
  totalCount: number
  totalPages: number
  startIndex: number
  endIndex: number

  constructor(data: Partial<PaginationInfo> = {}) {
    this.page = data.page ?? 1
    this.size = data.size ?? 10
    this.totalCount = data.totalCount ?? 0
    this.totalPages = data.totalPages ?? 0
    this.startIndex = data.startIndex ?? 0
    this.endIndex = data.endIndex ?? 0
  }
}

/**
 * 通用分页响应
 */
export class PaginatedResult<T> {
  items: T[]
  pagination: PaginationInfo

  constructor(data: Partial<PaginatedResult<T>> = {}) {
    this.items = data.items ?? []
    this.pagination = data.pagination ?? new PaginationInfo()
  }
}