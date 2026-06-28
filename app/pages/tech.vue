<!--
 * Fast SaaS - 产品技术说明页面
 * 版权所有 © 2025 Fast SaaS 作者。保留所有权利。
-->
<template>
  <div
    class="tech-page min-h-screen bg-gradient-to-b from-white via-gray-50 to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950"
  >
    <!-- Header Section -->
    <section class="hero-section relative isolate py-16 sm:py-20">
      <div class="absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl opacity-40">
        <div class="hero-glow" />
      </div>
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center space-y-8 animate-on-scroll">
          <span
            class="inline-flex items-center gap-2 rounded-full border border-primary-200/70 bg-white/70 px-4 py-1 text-sm font-medium text-primary-700 shadow-sm backdrop-blur dark:border-primary-500/40 dark:bg-primary-500/10 dark:text-primary-200"
          >
            <UIcon name="i-lucide-code-2" class="h-4 w-4" />
            技术架构详解
          </span>

          <div class="space-y-6">
            <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white">
              Fast SaaS
              <span class="block text-primary-600 dark:text-primary-400 mt-2">
                现代化全栈技术架构
              </span>
            </h1>
            <p class="text-xl sm:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
              基于最新的 Nuxt 4、Vue 3、TypeScript 技术栈，采用严格的分层架构设计，确保代码高内聚、低耦合，易于维护和扩展
            </p>
          </div>

          <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <NuxtLink
              to="/"
              class="w-full sm:w-auto px-8 py-4 text-xl bg-primary-600 text-white rounded-full shadow-md transition-colors duration-300 hover:bg-primary-700"
            >
              返回首页
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Tech Stack Overview -->
    <section class="py-16 sm:py-20 bg-gradient-to-br from-primary-50/40 via-white to-secondary-50/40 dark:from-primary-950/60 dark:via-gray-950 dark:to-secondary-950/40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center space-y-4 mb-12 animate-on-scroll">
          <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
            技术栈总览
          </h2>
          <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            精心选择的技术组合，确保最佳的开发体验和运行性能
          </p>
        </div>

        <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div v-for="(tech, index) in techStack" :key="tech.name"
               class="tech-card animate-on-scroll"
               :style="{ animationDelay: `${index * 100}ms` }">
            <div class="tech-icon-wrapper">
              <UIcon :name="tech.icon" class="h-8 w-8" />
            </div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">{{ tech.name }}</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400">{{ tech.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Technical Architecture Details -->
    <section class="py-16 sm:py-20">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center space-y-4 mb-12 animate-on-scroll">
          <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
            架构设计亮点
          </h2>
          <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            采用现代化技术栈，确保高性能、可扩展性和开发体验
          </p>
        </div>

        <div class="grid gap-8 lg:grid-cols-2">
          <div class="space-y-6 animate-on-scroll">
            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-layers" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  分层架构设计
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                严格遵循分层设计原则，API层、服务层、数据层职责清晰，确保代码高内聚、低耦合，便于维护和扩展
              </p>
            </div>

            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-shield-check" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  类型安全
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                全面的TypeScript支持，前后端共享类型定义，Drizzle
                ORM提供类型安全的数据库操作，减少运行时错误
              </p>
            </div>

            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-zap" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  现代化开发体验
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                基于Nuxt
                4的全栈框架，熟悉VUE和SQL即可上手。支持SSR、SSG、API路由，热重载开发，自动代码分割，优化生产环境性能
              </p>
            </div>
          </div>

          <div class="space-y-6 animate-on-scroll" style="animation-delay: 200ms">
            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-database" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  数据库设计
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                使用Drizzle
                ORM构建类型安全的数据库层，支持迁移管理、关系查询，MySQL数据库确保数据一致性和性能
              </p>
            </div>

            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-credit-card" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  支付集成
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                集成Creem、Stripe、支付宝支付平台，支持订阅计费、积分购买、Webhook处理，完整的支付流程和财务管理。支付宝只支持购买积分
              </p>
            </div>

            <div class="architecture-card">
              <div class="flex items-center gap-4 mb-4">
                <div class="tech-icon">
                  <UIcon name="i-lucide-lock" class="h-6 w-6" />
                </div>
                <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
                  安全认证
                </h3>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                JWT双token认证机制，密码加密，中间件统一权限控制，支持OAuth登录和邮箱登录,完整的管理后台
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Detailed Features Table -->
    <section class="py-16 sm:py-20 bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-950">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center space-y-4 mb-12 animate-on-scroll">
          <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
            详细功能对比
          </h2>
          <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            全面的功能模块覆盖，从用户中心到支付订阅，一站式解决方案
          </p>
        </div>

        <div class="overflow-x-auto animate-on-scroll">
          <table class="features-table">
            <thead>
              <tr>
                <th class="table-header">功能模块</th>
                <th class="table-header">具体功能</th>
                <th class="table-header">技术实现</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, index) in featureDetails" :key="index" class="table-row"
                :class="{ 'bg-gray-50 dark:bg-gray-900/50': index % 2 === 0 }">
                <td class="table-cell">
                  <div class="flex items-center gap-2">
                    <UIcon :name="item.icon" class="h-4 w-4 text-primary-600 dark:text-primary-400" />
                    <span class="font-medium">{{ item.module }}</span>
                  </div>
                </td>
                <td class="table-cell">{{ item.feature }}</td>
                <td class="table-cell">
                  <span class="text-sm text-gray-600 dark:text-gray-400">{{
                    item.technology
                  }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mt-8 text-center animate-on-scroll">
          <p class="text-sm text-gray-500 dark:text-gray-400">
            * 功能持续更新中，如有特殊需求可联系定制开发
          </p>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="py-16 sm:py-20">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          class="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-secondary-500 px-8 py-12 text-center shadow-xl dark:from-primary-700 dark:via-primary-600 dark:to-secondary-600 animate-on-scroll"
        >
          <h2 class="text-3xl sm:text-4xl font-bold text-white mb-4">
            准备好开始您的SaaS项目了吗？
          </h2>
          <p class="text-lg text-primary-50/90 mb-8 max-w-2xl mx-auto">
            使用 Fast SaaS 快速构建您的下一个成功产品，省去繁琐的基础架构搭建
          </p>
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 rounded-full font-semibold shadow-lg hover:bg-gray-100 transition-colors"
          >
            <UIcon name="i-lucide-arrow-left" class="h-5 w-5" />
            返回首页了解更多
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
interface FeatureDetail {
  module: string;
  feature: string;
  technology: string;
  status: "completed" | "in-progress" | "planned";
  icon: string;
}

interface TechStackItem {
  name: string;
  description: string;
  icon: string;
}

useSeoMeta({
  title: "技术架构 - Fast SaaS",
  description:
    "Fast SaaS 技术架构详解：Nuxt 4、Vue 3、TypeScript 全栈技术栈，分层架构设计，确保高性能和可扩展性",
  ogTitle: "Fast SaaS 技术架构",
  ogDescription:
    "基于Nuxt 4的现代化AI SaaS应用模板技术架构详解",
});

const techStack = computed((): TechStackItem[] => [
  {
    name: "Nuxt 4",
    description: "最新版全栈框架，支持SSR/SSG/API",
    icon: "i-lucide-rocket"
  },
  {
    name: "Vue 3",
    description: "组合式API，响应式开发体验",
    icon: "i-lucide-code"
  },
  {
    name: "TypeScript",
    description: "全栈类型安全，减少运行时错误",
    icon: "i-lucide-file-code"
  },
  {
    name: "Drizzle ORM",
    description: "类型安全的数据库操作",
    icon: "i-lucide-database"
  },
  {
    name: "MySQL",
    description: "企业级关系型数据库",
    icon: "i-lucide-server"
  },
  {
    name: "Tailwind CSS",
    description: "原子化CSS，快速构建UI",
    icon: "i-lucide-palette"
  },
  {
    name: "BullMQ",
    description: "异步任务队列处理",
    icon: "i-lucide-list-ordered"
  },
  {
    name: "Redis",
    description: "高性能缓存与会话管理",
    icon: "i-lucide-zap"
  }
]);

const featureDetails = computed((): FeatureDetail[] => [
  // 用户中心模块
  {
    module: "用户中心",
    feature: "用户注册/登录",
    technology: "JWT + Argon2",
    status: "completed",
    icon: "i-lucide-user-plus",
  },
  {
    module: "用户中心",
    feature: "OAuth集成",
    technology: "Google/GitHub OAuth",
    status: "completed",
    icon: "i-lucide-user-plus",
  },
  {
    module: "用户中心",
    feature: "邮箱登录注册",
    technology: "验证码 + 邮件服务",
    status: "completed",
    icon: "i-lucide-user-plus",
  },
  {
    module: "用户中心",
    feature: "密码重置",
    technology: "安全token + 邮件验证",
    status: "completed",
    icon: "i-lucide-user-plus",
  },

  // 订阅计费模块
  {
    module: "订阅计费",
    feature: "定价计划管理",
    technology: "动态配置 + 多计划支持",
    status: "completed",
    icon: "i-lucide-credit-card",
  },
  {
    module: "订阅计费",
    feature: "订阅创建/更新",
    technology: "Creem|Stripe API + Webhook",
    status: "completed",
    icon: "i-lucide-credit-card",
  },
  {
    module: "订阅计费",
    feature: "自动续费处理",
    technology: "Webhook",
    status: "completed",
    icon: "i-lucide-credit-card",
  },
  {
    module: "订阅计费",
    feature: "订阅取消",
    technology: "灵活的周期结束处理",
    status: "completed",
    icon: "i-lucide-credit-card",
  },

  // 积分系统模块
  {
    module: "积分系统",
    feature: "积分账户管理",
    technology: "双积分设计（购买积分+订阅计划中的积分额度）",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "积分系统",
    feature: "积分交易记录",
    technology: "完整的交易流水",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "积分系统",
    feature: "积分购买",
    technology: "Creem|Stripe|支付宝支付 ",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "异步任务队列",
    feature: "集成BullMQ",
    technology:
      "支持耗时任务异步执行+前端轮询任务结果机制，适合大模型调用类等耗时任务",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "AI应用开发",
    feature: "集成LangChain",
    technology: "支持openai协议兼容的所有大模型接入",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "AI应用开发",
    feature: "集成OpenRouter模型调用、字节火山引擎模型调用",
    technology: "几乎支持所有大模型的调用",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "AI应用开发",
    feature: "ai生图示例",
    technology: "提供了完整的ai生成图片示例功能，包含前后端。几分钟即可开发一个AI图片应用，文件缩略图、上传云存储都具备，开箱即用",
    status: "completed",
    icon: "i-lucide-coins",
  },
  {
    module: "管理后台",
    feature: "管理后台",
    technology: "提供完整的管理后台功能，包括核心数据面板、关键运营数据图表、异步任务监测、系统基础数据查询等",
    status: "completed",
    icon: "i-lucide-coins",
  },

  // 用量追踪模块
  {
    module: "用量追踪",
    feature: "积分扣费",
    technology: "完全自由定义操作计费",
    status: "completed",
    icon: "i-lucide-chart-bar",
  },
  {
    module: "用量追踪",
    feature: "实时余额显示",
    technology: "积分账户卡片",
    status: "in-progress",
    icon: "i-lucide-chart-bar",
  },

  // 支付集成模块
  {
    module: "支付集成",
    feature: "Creem|Stripe|支付宝支付对接",
    technology: "API集成",
    status: "completed",
    icon: "i-lucide-banknote",
  },
  {
    module: "支付集成",
    feature: "Webhook事件处理",
    technology: "事件验证 + 幂等处理",
    status: "completed",
    icon: "i-lucide-banknote",
  },
  {
    module: "支付集成",
    feature: "支付历史管理",
    technology: "完整支付记录 ",
    status: "completed",
    icon: "i-lucide-banknote",
  },

  // 技术架构模块
  {
    module: "技术架构",
    feature: "Nuxt 4全栈框架",
    technology: "Vue 3 + Nitro + TypeScript",
    status: "completed",
    icon: "i-lucide-layers",
  },
  {
    module: "技术架构",
    feature: "Drizzle ORM",
    technology: "类型安全的数据库操作",
    status: "completed",
    icon: "i-lucide-layers",
  },
  {
    module: "技术架构",
    feature: "MySQL数据库",
    technology: "关系型数据库 + 事务支持",
    status: "completed",
    icon: "i-lucide-layers",
  },
  {
    module: "技术架构",
    feature: "API设计规范",
    technology: "RESTful + 统一响应格式",
    status: "completed",
    icon: "i-lucide-layers",
  },
  {
    module: "技术架构",
    feature: "错误处理机制",
    technology: "统一异常处理 + 日志记录",
    status: "completed",
    icon: "i-lucide-layers",
  },
  {
    module: "技术架构",
    feature: "缓存系统",
    technology: "Redis ",
    status: "in-progress",
    icon: "i-lucide-layers",
  },

  // 前端UI模块
  {
    module: "前端UI",
    feature: "Nuxt UI v4组件库",
    technology: "现代化组件 + 深色模式",
    status: "completed",
    icon: "i-lucide-palette",
  },
  {
    module: "前端UI",
    feature: "响应式设计",
    technology: "Tailwind CSS + 移动优先",
    status: "completed",
    icon: "i-lucide-palette",
  },
  {
    module: "前端UI",
    feature: "状态管理",
    technology: "Pinia + 组合式API",
    status: "completed",
    icon: "i-lucide-palette",
  },
  {
    module: "前端UI",
    feature: "国际化支持",
    technology: "vue-i18n + 动态语言切换",
    status: "completed",
    icon: "i-lucide-palette",
  },

  // 安全性模块
  {
    module: "安全性",
    feature: "密码加密",
    technology: "Argon2算法",
    status: "completed",
    icon: "i-lucide-shield-check",
  },
  {
    module: "安全性",
    feature: "JWT安全",
    technology: "双token + 过期机制",
    status: "completed",
    icon: "i-lucide-shield-check",
  },
  {
    module: "安全性",
    feature: "权限控制",
    technology: "中间件 + 路由守卫",
    status: "completed",
    icon: "i-lucide-shield-check",
  },
]);

onMounted(() => {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("animate-in");
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  setTimeout(() => {
    document
      .querySelectorAll(".animate-on-scroll")
      .forEach((el) => observer.observe(el));
  }, 100);
});

definePageMeta({
  pageTransition: {
    name: "page",
    mode: "out-in",
  },
});
</script>

<style scoped>
@reference "@/assets/css/main.css";

.hero-glow {
  height: 480px;
  width: min(680px, 80%);
  background: radial-gradient(circle at center,
      rgba(99, 102, 241, 0.25),
      transparent 65%);
}

.tech-card {
  @apply rounded-2xl border border-gray-200 bg-white/80 p-6 text-center shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900/70;
}

.tech-icon-wrapper {
  @apply inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200 text-primary-600 dark:from-primary-900/60 dark:to-primary-800/60 dark:text-primary-200 mx-auto mb-4;
}

.architecture-card {
  @apply rounded-2xl border border-gray-200 bg-white/80 p-6 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900/70;
}

.tech-icon {
  @apply inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-900/40 dark:text-primary-200;
}

.features-table {
  @apply w-full border-collapse rounded-2xl overflow-hidden shadow-sm;
}

.table-header {
  @apply bg-gray-50 px-6 py-4 text-left text-sm font-semibold text-gray-900 dark:bg-gray-900/50 dark:text-white;
}

.table-row {
  @apply transition-colors duration-200 hover:bg-gray-100 dark:hover:bg-gray-800/50;
}

.table-cell {
  @apply px-6 py-4 text-sm text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-700;
}

.animate-on-scroll {
  opacity: 0;
  transform: translateY(20px);
  transition: opacity 0.6s ease, transform 0.6s ease;
}

.animate-in {
  opacity: 1;
  transform: translateY(0);
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (max-width: 768px) {
  .features-table {
    font-size: 0.875rem;
  }

  .table-header,
  .table-cell {
    padding: 0.75rem;
  }
}
</style>
