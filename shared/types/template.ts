/**
 * 模板系统相关类型定义
 * 前后端共用类型文件
 */

import type { PaginatedResult } from './page'

// 模板分类类型
export class TemplateCategory {
  id: number
  nameZh: string
  nameEn: string
  sortOrder: number
  status: 'enabled' | 'disabled'

  constructor(data: Partial<TemplateCategory>) {
    Object.assign(this, data)
  }

  // 获取当前语言下的分类名称
  getName(locale: string = 'zh'): string {
    return locale === 'en' ? this.nameEn : this.nameZh
  }
}

// 模板类型
export class Template {
  id: number
  name: string
  nameEn?: string
  categoryId: number
  previewImages: string[]
  userUploadImages?: string[]

  creditsRequired: number
  isRecommended: 'yes' | 'no'
  usageCount: number
  promptZh?: string
  promptEn?: string
 


  constructor(data: Partial<Template>) {
    Object.assign(this, data)
  }

  // 获取当前语言下的模板名称
  getName(locale: string = 'zh'): string {
    return locale === 'en' && this.nameEn ? this.nameEn : this.name
  }

  // 获取当前语言下的提示词
  getPrompt(locale: string = 'zh'): string | undefined {
    return locale === 'en' ? this.promptEn : this.promptZh
  }

  // 是否为推荐模板
  isRecommendedTemplate(): boolean {
    return this.isRecommended === 'yes'
  }


}

// 模板列表查询参数
export class TemplateQueryParams {
  categoryId?: number
  sort?: 'hot' | 'latest' // hot: 最热(使用次数), latest: 最新(创建时间)
  page?: number
  perPage?: number

  constructor(data: Partial<TemplateQueryParams> = {}) {
    Object.assign(this, {
      page: 1,
      perPage: 10,
      sort: 'latest',
      ...data
    })
  }
}

// 分页结果类型
export class TemplatePaginatedResult {
  items: Template[]
  pagination: {
    currentPage: number
    perPage: number
    total: number
    totalPages: number
  }

  constructor(data: Partial<TemplatePaginatedResult>) {
    Object.assign(this, data)
  }
}

// 模板统计类型
export class TemplateStats {
  totalTemplates: number
  enabledTemplates: number
  recommendedTemplates: number
  totalCategories: number

  constructor(data: Partial<TemplateStats>) {
    Object.assign(this, data)
  }
}



export type TemplatesResponse = PaginatedResult<TemplateList>



export type TemplateStatsResponse = TemplateStats

// 模板列表显示模型 - 专用于模板列表页面展示
export class TemplateList {
  id: number
  name: string
  nameEn?: string
  categoryId: number
  previewImages: string[]
  creditsRequired: number
  usageCount: number
  isRecommended: 'yes' | 'no'
  status: 'enabled' | 'disabled'
  category?: {
    id: number
    nameZh: string
    nameEn: string
  }


  constructor(data: Partial<TemplateList>) {
    Object.assign(this, data)
  }

  // 获取当前语言下的模板名称
  getName(locale: string = 'zh'): string {
    return locale === 'en' && this.nameEn ? this.nameEn : this.name
  }

  // 是否为推荐模板
  isRecommendedTemplate(): boolean {
    return this.isRecommended === 'yes'
  }


}

// 模板卡片显示类型
export interface TemplateCardData {
  id: number
  name: string
  nameEn?: string
  previewImages: string[]
  creditsRequired: number
  usageCount: number
  isRecommended: boolean
  category: {
    id: number
    nameZh: string
    nameEn: string
  }
}

// 模板筛选器类型
export interface TemplateFilter {
  categoryId?: number
  isRecommended?: boolean
  minCredits?: number
  maxCredits?: number
  keywords?: string
}

// 模板排序选项
export interface TemplateSortOption {
  value: 'hot' | 'latest' | 'credits_asc' | 'credits_desc'
  label: string
  description: string
}

