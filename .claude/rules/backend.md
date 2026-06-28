---
paths:
  - "server/**/*.ts"
---
## 后端代码规范（服务端）

### 分层架构
后端必须遵守严格的分层设计：
1. **控制器层（api）**：处理HTTP请求和响应，调用服务层进行业务逻辑处理
2. **服务层（Service）**：实现数据验证与业务逻辑


### API 接口规范
```javascript
//import path: ~~表示项目根目录 
import { billingHistoryService } from '~~server/services/billing/billing-history.service'
//导入logger
import { logger } from '~~/server/utils/logger'
//用于获取当前用户信息
import { getUserFromSession } from '~~/server/utils/session'
//参数验证错误
import { ValidateError } from '~~/server/utils/error'

//创建api响应的相关工具方法
import { createSuccessResponse, createErrorResponse, HttpStatus, ErrorMessages } from '~~shared/types/api'

export default defineEventHandler(async (event) => {
  try {
    // Get authenticated user
    const user = await getUserFromSession(event)

    // Get query parameters
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const size = parseInt(query.size as string) || 10

    // Use service layer to process business logic
    const billingHistory = await billingHistoryService.getUserBillingHistory(
      user.id, page, size
    )

    // Return response wrapped in ApiResponse
    return createSuccessResponse(billingHistory)

  } catch (error: any) {
    //ValidateError not record log
    if (error instanceof ValidateError) {
      return createErrorResponse(
        HttpStatus.BAD_REQUEST,
        error.message
      )
    }
    logger.error('Error in billing history API:', error)
    
    return createErrorResponse(
      HttpStatus.INTERNAL_SERVER_ERROR,
      ErrorMessages.INTERNAL_ERROR
    )
  }
})
```

### Service 层规范
```javascript
import { db } from '~~/server/database/client'
import { payments,Payment } from '~~/server/database/schema/schema'
import { eq, desc,and } from 'drizzle-orm'
import { BillingHistoryItem } from '~~/shared/types/billing'
import type { PaginatedResult } from '~~/shared/types/page';
import { PaginationParams } from '~~/shared/types/page'
import { paginateQuery } from '~~/server/support/pagination.service'
import { createFrom } from '~~/server/utils/object'
//参数验证错误
import { ValidateError } from '~~/server/utils/error'

export class BillingHistoryService {

  /**
   * Get user's billing history with pagination
   * Returns standardized PaginatedResult format
   */
  async getUserBillingHistory(
    userId: number,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResult<BillingHistoryItem>> {
    // Create pagination parameters
    const paginationParams = new PaginationParams({ page, size: limit })

    // Use the generic paginateQuery function
    const result = await paginateQuery(
      paginationParams,
      async (offset: number, limit: number) => {
        // Query for paginated payments
        const paymentResults: Payment[] = await db
          .select()
          .from(payments)
          .where(eq(payments.userId, userId))
          .orderBy(desc(payments.id))
          .limit(limit)
          .offset(offset)

        // Transform payments to billing history items
        return paymentResults.map(payment => {
          //使用工具类转换Payment到BillingHistoryItem，不要手动每个字段转换
          const item = createFrom(BillingHistoryItem, payment)
          return item
        })
      },
      async () => {
        // Query for total count
        const countResult = await db
          .select({ count: payments.id })
          .from(payments)
          .where(eq(payments.userId, userId))

        return countResult.length
      }
    )

    return result
  }

}

/**
 * Singleton instance of BillingHistoryService
 */
export const billingHistoryService = new BillingHistoryService()

export default billingHistoryService
```

## 关键规范要点

### 数据验证与错误处理
- 数据验证错误统一在service层抛出ValidateError
- 后端service中不要捕获异常，直接抛出异常，异常统一在api中处理
- 数据库多表写入操作应该在service中进行事务管理
- 数据库插入或更新后，不要调用returning()
MySQL 本身在使用 INSERT 后不支持原生的 returning。对于带有 autoincrement (或 serial) 类型的 primary keys，只有一种方法可以实现，即您可以通过 insertId 和 affectedRows 字段访问。

```
 const [result] = await db.insert(usersTable).values([{ name: 'John' }, { name: 'John1' }]);
 console.log(result.insertId,result.affectedRows)

```
 await db.transaction(async (trx:any) => {
  // 执行数据库操作
  await trx.insert(payments).values({
    userId: userId,
    amount: amount,
    currency: currency,
    status: 'success'
  })
 })
```

### 类型定义
- 请求参数与响应数据统一在shared/types中按功能模块定义
- 后端api接口统一返回数据类型为ApiResponse，其中data字段为服务器service返回的数据
- 使用createFrom函数转换数据库类型到共享类型

### 分页处理
- 前端使用UPagination组件
- 后端使用PaginationParams和PaginatedResult类型
- 后端使用paginateQuery函数处理分页逻辑

### 导入路径规则
- 通过绝对路径方式导入需要的模块，例如：
  ```javascript
  //从项目根目录导入AuthResponseData类型
  import { AuthResponseData } from '~~/shared/types/api'
  //数据库db导入
  import { db } from '~~/server/database/client'
  ```

### 日志记录
- 后端导入日志记录器：`import { logger } from '~~/server/utils/logger'`
- ValidateError不记录日志，其他错误需要记录日志

### 用户认证
- 后端api不要检查用户是否登录的逻辑，登录检查在中间件统一完成
- api中如果需要获取登录的用户，可以使用event.context.user.id获取用户id
