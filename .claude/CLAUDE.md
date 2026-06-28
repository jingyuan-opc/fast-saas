# CLAUDE.md

是一个基于 Nuxt 4 构建的全栈 AI SaaS 应用启动模板。

## 🛠️ 技术架构

### 前端技术栈

| 技术 | 说明 |
|------|------|
| **Nuxt 4** | 现代化全栈框架，支持 SSR、SSG、API 路由 |
| **Vue 3** | 渐进式 JavaScript 框架 |
| **Nuxt UI v4** | 美观现代的 UI 组件库 |
| **TypeScript** | 类型安全的 JavaScript 超集 |
| **Pinia** | 轻量级状态管理 |
| **Tailwind CSS** | 原子化 CSS 框架 |
| **Vue I18n** | 国际化支持 |

### 后端技术栈

| 技术 | 说明 |
|------|------|
| **Nitro** | Nuxt 4 内置服务器，支持多种部署场景 |
| **Drizzle ORM** | 类型安全的数据库 ORM，比 Prisma 更轻量 |
| **MySQL** | 可靠的关系型数据库 |
| **Zod** | Schema 验证库 |
| **jsonwebtoken** | JWT 令牌管理 |
| **BullMQ** | 基于 Redis 的任务队列 |
| **ioredis** | Redis 客户端 |
| **Nodemailer** | 邮件发送服务 |

### AI 集成技术

| 技术 | 说明 |
|------|------|
| **LangChain** | AI 应用开发框架 |
| **OpenAI SDK** | OpenAI API 客户端 |
| **OpenRouter** | 多模型聚合平台 |
| **字节火山引擎** | 国内大模型服务 |

### 目录结构规范
/
│  └─ i18n/locales/                  # 前端国际化文件目
├─ app/                          # 前端应用目录
│  ├─ app.vue                    # 应用入口
│  ├─ error.vue                  #Nuxt 应用程序中的错误页面
│  ├─ components/                # 组件目录
│  ├─ layouts/                   # 布局目录
│  └─ pages/                     # 页面目录
│  └─ assets/                     # 资源目录
│  └─ composables/                  # 组合式函数目录
│  └─ middleware/                  # 路由中间件目录
│  └─ plugins/                  # 插件目录
│  └─ utils/                  # 工具函数目录
│  └─ stores/                  # 状态管理目录
├─ server/                       # 服务器端目录
│  ├─ api/                       # API 路由
│  ├─ services/                  # 业务逻辑
│  └─ middleware/                # 中间件
│  └─ utils/                  # 工具函数目录
│  └─ types/                  # 服务端专用的类型定义目录
├─ └─ database/                     # 数据库schema及配置
│  └─ support/                  ai模型、支付集成、对象存储、异步任务等支持    
├─ drizzle/                      # 迁移文件
├─ shared/                   # 在Vue应用和服务器之间共享功能
    ├─ utils/                        # 前后端共用的工具函数
    ├─ types/                        # 前后端共用的类型定义目录
├─ public/                       # 静态资源
├─ tests/                       # 测试脚本等脚本文件
├─ docs/                       # 所有文档文件
├─ nuxt.config.ts                # Nuxt 配置
└─ package.json


## Common Commands

```bash
pnpm dev              # Start development server
pnpm build            # Build for production

```

### Database (Drizzle ORM + MySQL)
```bash
pnpm db:generate      # Generate migration files from schema changes
pnpm db:migrate       # Run database migrations
pnpm db:push          # Push schema 
```

### Code Quality
```bash
pnpm lint             # Run ESLint checks
pnpm lint:fix         # Auto-fix ESLint issues
pnpm typecheck        # TypeScript type checking
```


## High-Level Architecture

Full-stack SaaS bootstrapper with subscription billing and credit-based usage tracking. Built with Nuxt 4 (Vue 3), Drizzle ORM, and MySQL.

### Strict 3-Tier Layered Architecture

```
Client Layer (Vue 3/Nuxt 4) → API Routes (Nitro) → Service Layer → Database (Drizzle ORM)
```

**Critical Rule**: Maintain strict separation between layers:
- **API Layer** ([`server/api/`](server/api/)): HTTP handling, input validation (Zod), response formatting. Never put business logic here.
- **Service Layer** ([`server/services/`](server/services/)): Business logic, database transactions. Throw exceptions (don't catch). Return raw data (not wrapped in ApiResponse).
- **Database Layer** ([`server/database/`](server/database)): Data access via Drizzle ORM.

### Import Path Convention

- Use `~~/` prefix for absolute imports from project root
- Never use relative paths like `../../`
- Example: `import { db } from '~~/server/database/client'`

### Unified API Response Format

All API endpoints return `ApiResponse<T>` with shape: `{ code: number, data: T, message?: string }`


### Type System

- Shared types in [`shared/types/`](shared/types/) used by both frontend and backend
- Convert DB models to shared types using `createFrom()` utility from `shared/utils/object.ts`
- Database types auto-generated with `$inferSelect` and `$inferInsert`

### AUTO TEST
使用 devtools mcp 进行页面功能自动化测试和问题诊断。
测试时，需要先从项目里读取页面结构，规划好测试路径，使用devtools精确操作页面
如需登录，使用账户登录：
demo@fast-saas.com
Aa123456

