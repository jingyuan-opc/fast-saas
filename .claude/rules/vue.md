---
paths:
  - "app/**/*.{ts,vue}"
---

# 前端代码规范:Vue/Nuxt

### 基本要求
1. **国际化支持**：除admin页面外，所有页面都需要国际化文本，直接使用 `$t` 函数，不需要导入
2. **主题支持**：页面需要支持亮色与暗色主题
3. ** 使用toast：const toast = useToast()**
4. 尽可能利用页面宽度，不用现在最大宽度
5. 良好的响应式设计，优秀的页面设计
6. **分页组件**：所有分页统一使用分页组件，每页固定10条数据
   ```vue
   <UPagination v-model:page="page" :total="totalCount" size="lg" @update:page="onPageChange" show-last show-first />
   ```
7. admin curd页面：使用一个页面展示列表，新增、编辑使用对话框形式在列表页面操作。新增、修改操作不要返回数据库中的最新数据。需要在app/layouts/admin.vue中增加对应的导航链接。
8. 表单项目使用使用UFormField，而不是UFormField,USelectMunu组件的选项属性应该是items而不是options
   
 **如果需要使表格，请使用UTable组件，请务必参考app/pages/admin/tasks/index.vue**   



### Frontend API 调用规范
- 除了SSE接口，必须使用 `$api` 调用服务器接口
- SSE接口调用时，需要传入auth token：
```
  // 获取认证 token
const token = localStorage.getItem('auth_token')
const response = await fetch('/api/chat/stream', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
  },
```
- 使用泛型参数接受服务器接口返回的数据
- 不要使用 `response.data`，直接使用 `response`
- 不要捕获异常，让 `$api` 统一处理
example：

```javascript
// 导入共享的类型定义
import type { PaginatedResult } from '~~/shared/types/page'
import type { BillingHistoryItem } from '~~/shared/types/billing'
// Import shared formatting utilities
import { formatDate, getCurrencySymbol } from '~~/shared/utils/format'

// use $api to call server api
const { $api } = useNuxtApp()

const loading = ref(true)
const page = ref(1)
const perPage = 10

// State for billing data
const billingData = ref<PaginatedResult<BillingHistoryItem> | null>(null)

const loadBillingData = async () => {
  try {
    loading.value = true
    const response = await $api.get<PaginatedResult<BillingHistoryItem>>('/api/billing/history', {
      query: {
        page: page.value,
        size: perPage
      }
    })
    //do not use response.data, use response directly
    billingData.value = response

  //do not catch error, let $api handle it
  } finally {
    loading.value = false
  }
}
```

### UI 组件规范
- 优先使用 Nuxt UI v4 提供的组件，由于V4组件库变化较大，请查询文档：docs/nuxtui.llm.txt

- 遵循 Nuxt UI v4 的颜色系统：`primary`, `secondary`, `success`, `info`, `warning`, `error`, `neutral`
- 使用正确的 v4 语法：`<UButton color="neutral">按钮</UButton>`
