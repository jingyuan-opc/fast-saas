# Nuxt UI v4 完整使用指南

> 基于 Nuxt UI 官方文档 v4.2.0 整理

## 目录

1. [介绍](#介绍)
2. [安装配置](#安装配置)
3. [核心概念](#核心概念)
4. [常见组件使用](#常见组件使用)
5. [表单处理](#表单处理)
6. [颜色系统](#颜色系统)
7. [主题定制](#主题定制)
8. [迁移指南](#迁移指南)
9. [最佳实践](#最佳实践)

## 介绍

Nuxt UI v4 是一个基于 **Reka UI**、**Tailwind CSS v4** 和 **Tailwind Variants** 构建的现代UI库，提供100+生产就绪的组件。

### 核心特性

- ✨ **开发者体验优先**：直观的API、优秀的TypeScript支持、自动补全
- 🎨 **开箱即用的美观设计**：现代化、简洁的设计，可快速自定义主题
- ♿ **默认无障碍**：符合WAI-ARIA标准，支持键盘导航、焦点管理、屏幕阅读器
- 🚀 **生产就绪**：经过1000+测试，在生产环境中被数千个应用使用

### 技术栈

- **Reka UI**：提供无障碍组件基础
- **Tailwind CSS v4**：5倍更快构建速度，统一工具链
- **Tailwind Variants**：强大的主题系统，类型安全

## 安装配置

### 1. 安装 Nuxt UI

```bash
# pnpm
pnpm add @nuxt/ui

# yarn
yarn add @nuxt/ui

# npm
npm install @nuxt/ui
```

### 2. 配置 nuxt.config.ts

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui']
})
```

### 3. 导入 CSS

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
```

### 4. 包装应用

```vue
<!-- app.vue -->
<template>
  <UApp>
    <NuxtPage />
  </UApp>
</template>
```

### 5. 配置选项

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  ui: {
    prefix: 'U',           // 组件前缀，默认'U'
    fonts: true,           // 启用字体优化，默认true
    colorMode: true,       // 启用深色模式，默认true
    theme: {
      colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error'],
      transitions: true,   // 启用过渡动画，默认true
      defaultVariants: {
        color: 'primary',  // 默认颜色
        size: 'md'         // 默认大小
      }
    }
  }
})
```

## 核心概念

### 组件命名

所有组件以 `U` 前缀开头（如 `UButton`、`UModal`、`UTabs`），可在配置中修改。

### 颜色系统

Nuxt UI v4 使用预设的颜色系统：

- `primary` - 主色调
- `secondary` - 次要色调
- `success` - 成功（绿色）
- `info` - 信息（蓝色）
- `warning` - 警告（黄色/橙色）
- `error` - 错误（红色）
- `neutral` - 中性（灰色）

**❌ v3中的旧颜色（已废弃）：**
```vue
<!-- ❌ 错误：v3语法 -->
<UButton color="gray">按钮</UButton>
<UButton color="green">按钮</UButton>
<UButton color="red">按钮</UButton>
<UButton color="orange">按钮</UButton>
```

**✅ v4中的正确颜色：**
```vue
<!-- ✅ 正确：v4语法 -->
<UButton color="neutral">按钮</UButton>
<UButton color="success">按钮</UButton>
<UButton color="error">按钮</UButton>
<UButton color="warning">按钮</UButton>
```

### 变体系统

每个组件都有多个变体：

```vue
<UButton variant="solid">实心按钮</UButton>
<UButton variant="outline">轮廓按钮</UButton>
<UButton variant="soft">柔和按钮</UButton>
<UButton variant="subtle">微妙按钮</UButton>
<UButton variant="ghost">幽灵按钮</UButton>
<UButton variant="link">链接按钮</UButton>
```

### 尺寸系统

```vue
<UButton size="xs">超小</UButton>
<UButton size="sm">小</UButton>
<UButton size="md">中</UButton>
<UButton size="lg">大</UButton>
<UButton size="xl">超大</UButton>
<UButton size="2xl">双倍大</UButton>
```

## 常见组件使用

### Button 按钮

#### 基本用法

```vue
<template>
  <!-- 1. 使用默认插槽 -->
  <UButton>按钮</UButton>

  <!-- 2. 使用 label 属性 -->
  <UButton label="按钮" />

  <!-- 3. 只显示图标 -->
  <UButton icon="i-lucide-search" />
</template>
```

#### 颜色和变体

```vue
<template>
  <!-- 主要按钮 -->
  <UButton color="primary" variant="solid">
    提交
  </UButton>

  <!-- 次要按钮 -->
  <UButton color="neutral" variant="outline">
    取消
  </UButton>

  <!-- 成功按钮 -->
  <UButton color="success" variant="soft">
    确认
  </UButton>

  <!-- 危险按钮 -->
  <UButton color="error" variant="subtle">
    删除
  </UButton>

  <!-- 幽灵按钮 -->
  <UButton color="neutral" variant="ghost">
    更多信息
  </UButton>
</template>
```

#### 图标按钮

```vue
<template>
  <!-- 带前导图标 -->
  <UButton icon="i-lucide-rocket" leading>
    发射
  </UButton>

  <!-- 带尾随图标 -->
  <UButton trailing-icon="i-lucide-arrow-right">
    继续
  </UButton>

  <!-- 纯图标按钮 -->
  <UButton icon="i-lucide-search" color="primary" variant="solid" />
</template>
```

#### 加载状态

```vue
<template>
  <!-- 手动加载状态 -->
  <UButton loading :trailing="false">
    提交中...
  </UButton>

  <!-- 自动加载（推荐） -->
  <UButton loading-auto @click="handleSubmit">
    提交
  </UButton>
</template>

<script setup lang="ts">
async function handleSubmit() {
  // 自动显示加载状态
  await new Promise(resolve => setTimeout(resolve, 1000))
}
</script>
```

#### 链接按钮

```vue
<template>
  <!-- 导航链接 -->
  <UButton to="/dashboard" color="neutral" variant="outline">
    仪表盘
  </UButton>

  <!-- 外部链接 -->
  <UButton to="https://github.com" target="_blank">
    GitHub
  </UButton>

  <!-- 活跃状态 -->
  <UButton active color="neutral" variant="outline" active-color="primary">
    当前页
  </UButton>
</template>
```

### Modal 模态框

#### 基本用法

```vue
<template>
  <UModal>
    <UButton label="打开模态框" color="neutral" variant="subtle" />

    <template #content>
      <div class="p-6">
        <h3 class="text-lg font-semibold mb-4">模态框标题</h3>
        <p>模态框内容</p>
      </div>
    </template>
  </UModal>
</template>
```

#### 带标题和描述

```vue
<template>
  <UModal
    title="确认删除"
    description="此操作无法撤销，确定要删除吗？"
  >
    <UButton label="删除" color="error" variant="solid" />

    <template #body>
      <div class="p-4">
        <p>确认要删除这个项目吗？</p>
      </div>
    </template>
  </UModal>
</template>
```

#### 自定义头部和底部

```vue
<template>
  <UModal>
    <UButton label="打开" color="primary" variant="solid" />

    <template #header>
      <div class="flex items-center justify-between p-4">
        <h3 class="text-lg font-semibold">自定义头部</h3>
        <UButton icon="i-lucide-x" variant="ghost" color="neutral" />
      </div>
    </template>

    <template #body>
      <div class="p-4">
        <p>模态框内容</p>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end space-x-2 p-4">
        <UButton variant="outline">取消</UButton>
        <UButton color="primary">确认</UButton>
      </div>
    </template>
  </UModal>
</template>
```

#### 配置选项

```vue
<template>
  <!-- 无过渡动画 -->
  <UModal :transition="false">
    <!-- 内容 -->
  </UModal>

  <!-- 无遮罩层 -->
  <UModal :overlay="false">
    <!-- 内容 -->
  </UModal>

  <!-- 不可关闭 -->
  <UModal :dismissible="false" modal>
    <!-- 内容 -->
  </UModal>
</template>
```

### Tabs 标签页

#### 基本用法

```vue
<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

const items = ref<TabsItem[]>([
  {
    label: '账户',
    icon: 'i-lucide-user',
    slot: 'account'
  },
  {
    label: '密码',
    icon: 'i-lucide-lock',
    slot: 'password'
  }
])
</script>

<template>
  <UTabs :items="items">
    <template #account>
      <div class="p-4">
        <h3 class="text-lg font-semibold mb-4">账户设置</h3>
        <p>账户相关设置</p>
      </div>
    </template>

    <template #password>
      <div class="p-4">
        <h3 class="text-lg font-semibold mb-4">密码设置</h3>
        <p>密码相关设置</p>
      </div>
    </template>
  </UTabs>
</template>
```

#### 动态插槽绑定（重要！）

**❌ v3 语法（已废弃）：**
```vue
<template>
  <UTabs :items="items">
    <!-- ❌ 错误：v3静态插槽语法 -->
    <template #profile>
      <div>内容</div>
    </template>
  </UTabs>
</template>
```

**✅ v4 语法（正确）：**
```vue
<template>
  <UTabs :items="items">
    <!-- ✅ 正确：v4动态插槽语法 -->
    <template #[`${items[0].slot}`]>
      <div>内容</div>
    </template>
    <template #[`${items[1].slot}`]>
      <div>内容</div>
    </template>
  </UTabs>
</template>
```

#### 简化用法（推荐）

```vue
<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

const items = ref<TabsItem[]>([
  {
    label: '账户',
    content: '这是账户标签页的内容'
  },
  {
    label: '密码',
    content: '这是密码标签页的内容'
  }
])
</script>

<template>
  <UTabs :items="items" />
</template>
```

#### 只显示标签

```vue
<script setup lang="ts">
const items = ref([
  { label: '标签1' },
  { label: '标签2' },
  { label: '标签3' }
])
</script>

<template>
  <UTabs :content="false" :items="items" />
</template>
```

### Avatar 头像

#### 基本用法

```vue
<template>
  <!-- 带名字和头像 -->
  <UAvatar
    src="/avatar.jpg"
    alt="张三"
    size="md"
  />

  <!-- 只显示图标 -->
  <UAvatar
    icon="i-lucide-user"
    size="md"
  />

  <!-- 不同尺寸 -->
  <UAvatar size="xs" icon="i-lucide-user" />
  <UAvatar size="sm" icon="i-lucide-user" />
  <UAvatar size="md" icon="i-lucide-user" />
  <UAvatar size="lg" icon="i-lucide-user" />
  <UAvatar size="xl" icon="i-lucide-user" />
  <UAvatar size="2xl" icon="i-lucide-user" />
  <UAvatar size="3xl" icon="i-lucide-user" />
</template>
```

#### 状态徽章

```vue
<template>
  <!-- 在线状态 -->
  <UAvatar
    src="/avatar.jpg"
    alt="用户"
    size="md"
    status="online"
  />

  <!-- 忙碌状态 -->
  <UAvatar
    src="/avatar.jpg"
    alt="用户"
    size="md"
    status="busy"
  />

  <!-- 离线状态 -->
  <UAvatar
    src="/avatar.jpg"
    alt="用户"
    size="md"
    status="offline"
  />
</template>
```

#### 头像组

```vue
<template>
  <UAvatarGroup size="md" :max="3">
    <UAvatar src="/avatar1.jpg" alt="用户1" />
    <UAvatar src="/avatar2.jpg" alt="用户2" />
    <UAvatar src="/avatar3.jpg" alt="用户3" />
    <UAvatar src="/avatar4.jpg" alt="用户4" />
  </UAvatarGroup>
</template>
```

### Badge 徽章

#### 基本用法

```vue
<template>
  <!-- 不同颜色 -->
  <UBadge color="primary">主要</UBadge>
  <UBadge color="success">成功</UBadge>
  <UBadge color="warning">警告</UBadge>
  <UBadge color="error">错误</UBadge>
  <UBadge color="info">信息</UBadge>
  <UBadge color="neutral">中性</UBadge>

  <!-- 不同变体 -->
  <UBadge variant="solid" color="primary">实心</UBadge>
  <UBadge variant="soft" color="primary">柔和</UBadge>
  <UBadge variant="outline" color="primary">轮廓</UBadge>
  <UBadge variant="subtle" color="primary">微妙</UBadge>

  <!-- 不同尺寸 -->
  <UBadge size="xs">超小</UBadge>
  <UBadge size="sm">小</UBadge>
  <UBadge size="md">中</UBadge>
  <UBadge size="lg">大</UBadge>
</template>
```

## 表单处理

### Form 表单组件

#### 使用 Zod 验证（推荐）

```vue
<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

// 定义验证 schema
const schema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(8, '密码至少8个字符'),
  rememberMe: z.boolean().optional()
})

type Schema = z.output<typeof schema>

// 表单状态
const state = reactive<Partial<Schema>>({
  email: undefined,
  password: undefined,
  rememberMe: false
})

// 提交处理
const toast = useToast()
async function onSubmit(event: FormSubmitEvent<Schema>) {
  toast.add({
    title: '提交成功',
    description: '表单已成功提交',
    color: 'success'
  })
  console.log(event.data)
}
</script>

<template>
  <UForm :schema="schema" :state="state" @submit="onSubmit">
    <UFormField label="邮箱" name="email" required>
      <UInput
        v-model="state.email"
        type="email"
        placeholder="请输入邮箱"
      />
    </UFormField>

    <UFormField label="密码" name="password" required>
      <UInput
        v-model="state.password"
        type="password"
        placeholder="请输入密码"
      />
    </UFormField>

    <UFormField>
      <UCheckbox v-model="state.rememberMe" label="记住我" />
    </UFormField>

    <UButton type="submit" color="primary" block>
      登录
    </UButton>
  </UForm>
</template>
```

#### 使用 Valibot 验证

```vue
<script setup lang="ts">
import * as v from 'valibot'
import type { FormSubmitEvent } from '@nuxt/ui'

const schema = v.object({
  fullName: v.pipe(v.string(), v.nonEmpty('请输入姓名')),
  age: v.pipe(v.number(), v.minValue(0, '年龄不能为负数'))
})

type Schema = v.InferOutput<typeof schema>

const state = reactive({
  fullName: '',
  age: undefined as number | undefined
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  console.log(event.data)
}
</script>

<template>
  <UForm :schema="schema" :state="state" @submit="onSubmit">
    <UFormField label="姓名" name="fullName" required>
      <UInput v-model="state.fullName" />
    </UFormField>

    <UFormField label="年龄" name="age" required>
      <UInput v-model.number="state.age" type="number" />
    </UFormField>

    <UButton type="submit">提交</UButton>
  </UForm>
</template>
```

#### 自定义验证

```vue
<script setup lang="ts">
import type { FormError } from '#ui/types'

const state = reactive({
  username: '',
  email: ''
})

// 自定义验证函数
function validate(state: typeof state): FormError<string>[] {
  const errors: FormError<string>[] = []

  if (!state.username?.trim()) {
    errors.push({ name: 'username', message: '用户名不能为空' })
  }

  if (!state.email?.trim()) {
    errors.push({ name: 'email', message: '邮箱不能为空' })
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) {
    errors.push({ name: 'email', message: '请输入有效的邮箱地址' })
  }

  return errors
}

async function onSubmit() {
  const errors = validate(state)
  if (errors.length > 0) {
    console.log('表单验证失败', errors)
    return
  }
  console.log('提交成功', state)
}
</script>

<template>
  <UForm :validate="validate" :state="state" @submit="onSubmit">
    <UFormField label="用户名" name="username">
      <UInput v-model="state.username" />
    </UFormField>

    <UFormField label="邮箱" name="email">
      <UInput v-model="state.email" />
    </UFormField>

    <UButton type="submit">提交</UButton>
  </UForm>
</template>
```

### Input 输入框

#### 基本用法

```vue
<template>
  <!-- 文本输入 -->
  <UInput v-model="value" placeholder="请输入文本" />

  <!-- 密码输入 -->
  <UInput v-model="password" type="password" placeholder="请输入密码" />

  <!-- 数字输入 -->
  <UInput v-model.number="age" type="number" placeholder="年龄" />

  <!-- 带图标 -->
  <UInput
    v-model="email"
    type="email"
    icon="i-lucide-mail"
    placeholder="邮箱地址"
  />

  <!-- 带前导和尾随内容 -->
  <UInput
    v-model="price"
    type="number"
  >
    <template #leading>
      <span class="text-gray-500">$</span>
    </template>
    <template #trailing>
      <span class="text-gray-500">USD</span>
    </template>
  </UInput>

  <!-- 禁用状态 -->
  <UInput v-model="disabled" disabled placeholder="禁用状态" />

  <!-- 只读状态 -->
  <UInput v-model="readonly" readonly placeholder="只读状态" />
</template>
</script>
```

#### 尺寸变体

```vue
<template>
  <UInput size="xs" placeholder="超小尺寸" />
  <UInput size="sm" placeholder="小尺寸" />
  <UInput size="md" placeholder="中尺寸" />
  <UInput size="lg" placeholder="大尺寸" />
  <UInput size="xl" placeholder="超大尺寸" />
</template>
```

#### 颜色变体

```vue
<template>
  <UInput color="primary" placeholder="主色调" />
  <UInput color="success" placeholder="成功" />
  <UInput color="warning" placeholder="警告" />
  <UInput color="error" placeholder="错误" />
</template>
```

## 颜色系统

### 颜色值说明

Nuxt UI v4 使用以下颜色值：

| 颜色 | 用途 | 实际颜色 |
|------|------|----------|
| `primary` | 主操作 | 蓝色系 |
| `secondary` | 次要操作 | 紫色系 |
| `success` | 成功状态 | 绿色系 |
| `info` | 信息提示 | 蓝色系 |
| `warning` | 警告提示 | 黄色/橙色系 |
| `error` | 错误状态 | 红色系 |
| `neutral` | 中性文本 | 灰色系 |

### 常见错误

**❌ 以下都是错误的颜色值：**

```vue
<!-- ❌ 这些颜色在v4中不存在 -->
<UButton color="gray">   <!-- 应该用 neutral -->
<UButton color="green">  <!-- 应该用 success -->
<UButton color="red">    <!-- 应该用 error -->
<UButton color="orange"> <!-- 应该用 warning -->
<UButton color="blue">   <!-- 应该用 primary 或 info -->
```

**✅ 正确的颜色值：**

```vue
<!-- ✅ 使用v4推荐的颜色 -->
<UButton color="neutral">    <!-- 灰色 -->
<UButton color="success">    <!-- 绿色 -->
<UButton color="error">      <!-- 红色 -->
<UButton color="warning">    <!-- 橙色 -->
<UButton color="primary">    <!-- 蓝色 -->
<UButton color="info">       <!-- 蓝色 -->
```

### 自定义颜色

```ts
// app.config.ts
export default defineAppConfig({
  ui: {
    primary: 'violet',  // 自定义主色调
    gray: 'slate'       // 自定义中性色
  }
})
```

## 主题定制

### 全局主题配置

```ts
// app.config.ts
export default defineAppConfig({
  ui: {
    // 按钮组件
    button: {
      variants: {
        color: {
          primary: {
            solid: 'bg-primary-500 hover:bg-primary-600',
            outline: 'border-primary-500 text-primary-500 hover:bg-primary-50'
          }
        }
      }
    },

    // 头部组件
    card: {
      rounded: 'lg',
      shadow: 'xl'
    }
  }
})
```

### 组件样式覆盖

```vue
<template>
  <!-- 使用自定义类 -->
  <UButton
    class="custom-button"
    color="primary"
  >
    自定义按钮
  </UButton>
</template>

<style>
.custom-button {
  @apply rounded-full;
}
</style>
```

## 迁移指南

### 从 v3 迁移到 v4

#### 1. 颜色更改

```diff
- <UButton color="gray">      → <UButton color="neutral">
- <UButton color="green">     → <UButton color="success">
- <UButton color="red">       → <UButton color="error">
- <UButton color="orange">    → <UButton color="warning">
```

#### 2. Modal 组件更改

```diff
- <UModal :ui="{ width: 'max-w-md' }">  → <UModal :ui="{ content: 'max-w-md' }">
```

#### 3. Tabs 组件更改

```diff
- <UTabs :items="items">
-   <template #profile>            → <UTabs :items="items">
-     <div>内容</div>                <template #[`${items[0].key}`]>
-   </template>                        <div>内容</div>
- </UTabs>                             </template>
                                   </UTabs>
```

#### 4. Input 绑定更改

```diff
- <UInput v-model.nullify="value" />  → <UInput v-model.nullable="value" />
```

#### 5. 表单验证更改

```diff
- const errors = {}                   → const errors: FormError<string>[] = []
- errors[field] = 'message'           → errors.push({ name: field, message })
- return errors                       → return errors
```

### 常见迁移问题

#### 问题1：FormError 类型错误

**错误信息：**
```
Type '{}' is not assignable to type 'FormError<string>[] | Promise<FormError<string>[]>'
```

**解决方案：**
```vue
<script setup lang="ts">
import type { FormError } from '#ui/types'

// ❌ 错误写法
const validate = (state: any) => {
  const errors = {}
  if (!state.name) {
    errors.name = 'Name is required'
  }
  return errors
}

// ✅ 正确写法
const validate = (state: any): FormError<string>[] => {
  const errors: FormError<string>[] = []
  if (!state.name) {
    errors.push({ name: 'name', message: 'Name is required' })
  }
  return errors
}
</script>
```

#### 问题2：$fetch 响应类型错误

**错误信息：**
```
Property 'success' does not exist on type '{ message: string; code: number; }'
```

**解决方案：**
```vue
<script setup lang="ts">
// ❌ 错误写法
const response = await $fetch('/api/data')
if (response.success) {  // 编译错误
  console.log(response.data)
}

// ✅ 正确写法
const response = await $fetch('/api/data') as any
if (response.success) {
  console.log(response.data)
}

// 或类型守卫
const response = await $fetch('/api/data') as { success: boolean; data: any }
if (response.success) {
  console.log(response.data)
}
</script>
```

#### 问题3：Modal 宽度配置错误

**错误信息：**
```
Property 'width' does not exist on type '{ content?: ClassNameValue, ... }'
```

**解决方案：**
```vue
<!-- ❌ 错误写法 -->
<UModal :ui="{ width: 'max-w-md' }">
  <!-- 内容 -->
</UModal>

<!-- ✅ 正确写法 -->
<UModal :ui="{ content: 'max-w-md' }">
  <!-- 内容 -->
</UModal>
```

#### 问题4：Tabs 插槽错误

**错误信息：**
```
Property 'profile' does not exist on type 'TabsSlots'
```

**解决方案：**
```vue
<script setup lang="ts">
// ❌ 错误写法
<UTabs :items="items">
  <template #profile>        <!-- 静态插槽名 -->
    <div>内容</div>
  </template>
</UTabs>

// ✅ 正确写法
<UTabs :items="items">
  <template #[`${items[0].slot}`]>  <!-- 动态插槽名 -->
    <div>内容</div>
  </template>
</UTabs>
</script>
```

## 最佳实践

### 1. 组件选择

```vue
<!-- ✅ 使用语义化的组件 -->
<UButton color="primary" variant="solid">提交</UButton>
<UButton color="neutral" variant="outline">取消</UButton>
<UButton color="error" variant="subtle">删除</UButton>

<!-- ❌ 避免使用错误的颜色 -->
<UButton color="gray">gray</UButton>
<UButton color="green">green</UButton>
<UButton color="red">red</UButton>
```

### 2. 表单处理

```vue
<!-- ✅ 使用 Schema 验证 -->
<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const schema = z.object({
  email: z.string().email('无效的邮箱'),
  password: z.string().min(8, '至少8个字符')
})

const state = reactive({
  email: '',
  password: ''
})

async function onSubmit(event: FormSubmitEvent<z.infer<typeof schema>>) {
  // 处理提交
}
</script>

<!-- ✅ 正确的表单结构 -->
<UForm :schema="schema" :state="state" @submit="onSubmit">
  <UFormField label="邮箱" name="email">
    <UInput v-model="state.email" type="email" />
  </UFormField>
  <UButton type="submit">登录</UButton>
</UForm>
```

### 3. 错误处理

```vue
<script setup lang="ts">
const loading = ref(false)
const toast = useToast()

async function handleSubmit() {
  loading.value = true
  try {
    // 业务逻辑
    const response = await $fetch('/api/data', { method: 'POST' }) as any

    if (response.success) {
      toast.add({
        title: '成功',
        description: '操作已完成',
        color: 'success'
      })
    }
  } catch (error: any) {
    toast.add({
      title: '错误',
      description: error.data?.message || '操作失败',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UButton
    color="primary"
    variant="solid"
    :loading="loading"
    @click="handleSubmit"
  >
    提交
  </UButton>
</template>
```

### 4. 响应式设计

```vue
<template>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    <!-- 响应式卡片 -->
    <UCard>
      <template #header>
        <h3 class="text-lg font-semibold">卡片标题</h3>
      </template>
      <p>卡片内容</p>
    </UCard>
  </div>
</template>
```

### 5. 无障碍支持

```vue
<!-- ✅ 包含必要的无障碍属性 -->
<UButton
  aria-label="删除项目"
  title="删除这个项目"
  color="error"
  variant="ghost"
  icon="i-lucide-trash"
/>

<!-- ✅ 正确的表单标签 -->
<UFormField label="邮箱地址" name="email" required>
  <UInput
    v-model="email"
    type="email"
    aria-describedby="email-error"
    :aria-invalid="!!errors.email"
  />
</UFormField>
```

### 6. 性能优化

```vue
<script setup lang="ts">
// ✅ 使用 v-model.nullable 避免空值问题
const value = ref<string | null>(null)

// ✅ 异步组件懒加载
const LazyModal = defineAsyncComponent(() => import('./Modal.vue'))

// ✅ 合理使用过渡
<template>
  <Transition name="fade">
    <div v-if="show">内容</div>
  </Transition>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
```

## 常见错误排查

### 1. TypeScript 错误

```ts
// ❌ 类型未定义
import { MyType } from './types'

// ✅ 正确导入
import type { MyType } from './types'
```

### 2. 组件属性错误

```vue
<!-- ❌ 错误的颜色 -->
<UButton color="gray">按钮</UButton>

<!-- ✅ 正确的颜色 -->
<UButton color="neutral">按钮</UButton>
```

### 3. 响应式错误

```vue
<!-- ❌ 可能为 undefined -->
<template>
  <div>{{ items[0].label }}</div>
</template>

<!-- ✅ 安全访问 -->
<template>
  <div>{{ items[0]?.label }}</div>
</template>
```

## 参考资料

- [Nuxt UI 官方文档](https://ui.nuxt.com/)
- [Reka UI 文档](https://reka-ui.com/)
- [Tailwind CSS 文档](https://tailwindcss.com/)
- [TypeScript 文档](https://www.typescriptlang.org/)
- [Vue 3 文档](https://vuejs.org/)

---

## 总结

Nuxt UI v4 是一个功能强大、设计精美的现代UI库。通过本文档，您应该能够：

1. ✅ 正确安装和配置 Nuxt UI v4
2. ✅ 使用主要组件（Button、Modal、Tabs、Form等）
3. ✅ 理解颜色系统和主题定制
4. ✅ 正确处理表单验证
5. ✅ 从 v3 迁移到 v4
6. ✅ 应用最佳实践和避免常见错误

如有问题，请参考[官方文档](https://ui.nuxt.com/)或提交 Issue。
