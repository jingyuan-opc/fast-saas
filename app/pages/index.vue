<!--
 * Fast SaaS - 首页
 * 版权所有 © 2025 Fast SaaS 作者。保留所有权利。
-->
<template>
  <div>
    <UAlert color="warning" title="演示账户：demo@fast-saas.com | Aa123456" description="此环境为演示环境，所有操作接入的都是测试环境，包括支付。您可以使用此账户来体验Fast SaaS的所有功能。" icon="mdi:lightbulb-alert" />
    <div
      class="sales-page min-h-screen bg-gradient-to-b from-white via-gray-50 to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950"
    >
      <!-- Hero Section -->
      <section class="hero-section relative isolate py-16 sm:py-20 lg:py-28">
        
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-8 animate-on-scroll">
            <span
              class="inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-white/70 px-4 py-1 text-sm font-medium text-emerald-700 shadow-sm backdrop-blur dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
            >
              <UIcon name="i-lucide-sparkles" class="h-4 w-4" />
              早鸟价 · 限时优惠
            </span>

            <div class="space-y-6">
              <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white">
                48小时上线你的AI产品
                <span class="block text-emerald-600 dark:text-emerald-400 mt-2">
                  完整源码 · 一站式解决方案
                </span>
              </h1>
              <p class="text-xl sm:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
                完整的用户系统、支付订阅、积分计费、AI大模型集成，开箱即用。只需熟悉Vue和SQL即可立即开发自己的业务产品！
              </p>
            </div>

            <!-- 价格展示 -->
            <div class="flex flex-col gap-6 justify-center items-center">
              <div class="pricing-display text-center">
                <!-- 原价锚定 -->
                <div class="text-gray-400 line-through text-xl mb-2">
                  原价 ¥1688
                </div>

                <!-- 现价 -->
                <div class="flex items-baseline justify-center gap-2 mb-4">
                  <span class="text-5xl sm:text-6xl font-bold text-emerald-600 dark:text-emerald-400">
                    ¥1288
                  </span>
                  <span class="text-xl text-emerald-600 dark:text-emerald-400 font-medium">
                    早鸟价
                  </span>
                </div>

                <!-- 紧迫感 -->
                <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-6 py-3 mb-4">
                  <div class="flex items-center justify-center gap-2 text-red-600 dark:text-red-400">
                    <UIcon name="i-lucide-alarm-clock" class="h-5 w-5" />
                    <span class="font-medium">限时优惠，仅剩 <strong class="text-lg">68</strong> 个名额</span>
                  </div>
                </div>
              </div>

              <!-- CTA按钮 -->
              <UButton
                size="xl"
                color="emerald"
                class="w-full sm:w-auto px-12 py-5 text-xl font-bold"
                :ui="{ rounded: 'rounded-xl' }"
                @click="scrollToPurchase"
              >
                🚀 立即抢购早鸟价
              </UButton>

              <!-- 保障 -->
              <div class="flex flex-wrap justify-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                <span class="flex items-center gap-1">
                  <UIcon name="i-lucide-shield-check" class="h-4 w-4 text-emerald-500" />
                  技术服务群
                </span>
                <span class="flex items-center gap-1">
                  <UIcon name="i-lucide-infinity" class="h-4 w-4 text-emerald-500" />
                  终身免费更新
                </span>
                <span class="flex items-center gap-1">
                  <UIcon name="i-lucide-headphones" class="h-4 w-4 text-emerald-500" />
                  专属技术支持群
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Pain Points Section -->
      <section class="py-16 sm:py-20 bg-gray-50 dark:bg-gray-900">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              你是不是也遇到过这些问题？
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              从零搭建SaaS应用，每一步都是坑
            </p>
          </div>

          <div class="grid gap-6 md:grid-cols-3">
            <div v-for="(pain, index) in painPoints" :key="pain.title"
                 class="pain-card animate-on-scroll"
                 :style="{ animationDelay: `${index * 100}ms` }">
              <div class="pain-icon">
                <UIcon :name="pain.icon" class="h-6 w-6" />
              </div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {{ pain.title }}
              </h3>
              <p class="text-gray-600 dark:text-gray-300">{{ pain.description }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Comparison Section -->
      <section class="py-16 sm:py-20">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              自己开发 vs Fast SaaS
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300">
              时间就是金钱，把精力放在真正重要的事情上
            </p>
          </div>

          <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden animate-on-scroll">
            <!-- 表头 -->
            <div class="grid grid-cols-3 bg-gray-100 dark:bg-gray-700">
              <div class="p-4 font-semibold text-gray-700 dark:text-gray-200">功能模块</div>
              <div class="p-4 font-semibold text-gray-700 dark:text-gray-200 text-center">自己开发</div>
              <div class="p-4 font-semibold text-emerald-600 dark:text-emerald-400 text-center">Fast SaaS</div>
            </div>

            <!-- 对比行 -->
            <div v-for="(row, index) in comparisonData" :key="row.feature"
                 :class="['grid grid-cols-3', index % 2 === 0 ? 'bg-gray-50 dark:bg-gray-800/50' : '']">
              <div class="p-4 text-gray-700 dark:text-gray-300">{{ row.feature }}</div>
              <div class="p-4 text-center text-gray-500 dark:text-gray-400">{{ row.selfDev }}</div>
              <div class="p-4 text-center text-emerald-600 dark:text-emerald-400 font-medium">{{ row.fastSaas }}</div>
            </div>

            <!-- 总结行 -->
            <div class="grid grid-cols-3 bg-emerald-50 dark:bg-emerald-900/20 border-t-2 border-emerald-200 dark:border-emerald-700">
              <div class="p-4 font-bold text-gray-900 dark:text-white">总计</div>
              <div class="p-4 text-center">
                <div class="text-2xl font-bold text-gray-700 dark:text-gray-300">2-3个月</div>
                <div class="text-sm text-gray-500">+ 人力成本</div>
              </div>
              <div class="p-4 text-center">
                <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">¥1288</div>
                <div class="text-sm text-emerald-500">立即开始</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Video Demo Section -->
      <section id="demo-video" class="py-12 sm:py-16 overflow-hidden bg-gray-50 dark:bg-gray-900">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              产品演示
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              观看演示视频，了解 Fast SaaS 如何帮助您快速构建和上线 AI 应用
            </p>
          </div>
          <div class="relative animate-on-scroll">
            <!-- Decorative background elements -->
            <div class="absolute -top-24 -left-24 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl dark:bg-emerald-500/5"></div>
            <div class="absolute -bottom-24 -right-24 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl dark:bg-primary-500/5"></div>

            <!-- Video Container -->
            <div class="relative mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-white p-2 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
              <!-- Browser Header Mockup -->
              <div class="flex items-center gap-2 px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 rounded-t-xl">
                <div class="flex gap-1.5">
                  <div class="w-3 h-3 rounded-full bg-red-400/80"></div>
                  <div class="w-3 h-3 rounded-full bg-yellow-400/80"></div>
                  <div class="w-3 h-3 rounded-full bg-green-400/80"></div>
                </div>
                <div class="mx-auto px-3 py-1 bg-white dark:bg-gray-900 rounded-md text-xs text-gray-400 border border-gray-100 dark:border-gray-800 w-1/2 text-center truncate">
                  fast-saas.top
                </div>
              </div>

              <!-- Video Content -->
              <div class="relative overflow-hidden rounded-b-xl bg-gray-900">
                <video class="mx-auto w-full" controls preload="metadata"
                  poster="https://cos.ai-photos.art/fast-saas/project-video.mp4">
                  <source src="http://cos.ai-photos.art/fast-saas/project-video.mp4" type="video/mp4">
                  您的浏览器不支持视频播放。
                </video>
              </div>
            </div>

            <!-- Video Stats/Highlights -->
            <div class="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8">
              <div class="text-center">
                <div class="text-3xl font-bold text-gray-900 dark:text-white">100%</div>
                <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">全栈 TypeScript</div>
              </div>
              <div class="text-center">
                <div class="text-3xl font-bold text-gray-900 dark:text-white">3小时</div>
                <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">极速上线</div>
              </div>
              <div class="text-center">
                <div class="text-3xl font-bold text-gray-900 dark:text-white">10+</div>
                <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">核心功能模块</div>
              </div>
              <div class="text-center">
                <div class="text-3xl font-bold text-gray-900 dark:text-white">省¥2万+</div>
                <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">开发成本</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Core Features Grid -->
      <section class="py-16 sm:py-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              核心特色功能
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              基于现代技术栈构建，提供完整的SaaS业务功能模块
            </p>
          </div>

          <div class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <div v-for="(feature, index) in coreFeatures" :key="feature.title" class="feature-card animate-on-scroll"
              :style="{ animationDelay: `${index * 100}ms` }">
              <div class="feature-icon">
                <UIcon :name="feature.icon" class="h-6 w-6" />
              </div>
              <h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                {{ feature.title }}
              </h3>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                {{ feature.description }}
              </p>
              <div class="mt-4 flex flex-wrap gap-2">
                <span v-for="tag in feature.tags" :key="tag"
                  class="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  {{ tag }}
                </span>
              </div>
            </div>
          </div>

          <!-- 查看技术详情链接 -->
          <div class="mt-12 text-center animate-on-scroll">
            <NuxtLink to="/tech" class="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors">
              <span>查看完整技术架构和功能列表</span>
              <UIcon name="i-lucide-arrow-right" class="h-4 w-4" />
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- Testimonials Section -->
      <section class="py-16 sm:py-20 bg-gray-50 dark:bg-gray-900">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              他们正在使用 Fast SaaS
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300">
              真实用户的真实反馈
            </p>
          </div>

          <div class="grid gap-6 md:grid-cols-3">
            <div v-for="testimonial in testimonials" :key="testimonial.name"
                 class="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-100 dark:border-gray-700 animate-on-scroll">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-2xl">
                  {{ testimonial.avatar }}
                </div>
                <div>
                  <div class="font-semibold text-gray-900 dark:text-white">{{ testimonial.name }}</div>
                  <div class="text-sm text-gray-500 dark:text-gray-400">{{ testimonial.role }}</div>
                </div>
              </div>
              <p class="text-gray-600 dark:text-gray-300 leading-relaxed">
                "{{ testimonial.content }}"
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Purchase Plans -->
      <section
        ref="purchaseSection"
        class="py-16 sm:py-20 bg-gradient-to-br from-emerald-50/40 via-white to-emerald-50/40 dark:from-emerald-950/60 dark:via-gray-950 dark:to-emerald-950/40"
      >
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              选择最适合您的方案
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              透明定价，无隐藏费用，一次购买终身使用
            </p>
          </div>

          <div class="max-w-4xl mx-auto">
            <div
              class="bg-white dark:bg-gray-900 rounded-3xl shadow-xl border border-emerald-200 dark:border-emerald-700 overflow-hidden animate-on-scroll"
            >
              <!-- Header - 修改价格展示 -->
              <div class="bg-gradient-to-r from-emerald-600 to-emerald-500 px-8 py-6 text-center">
                <div class="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-sm font-medium text-white mb-4">
                  <UIcon name="i-lucide-flame" class="h-4 w-4" />
                  早鸟价 · 限时优惠
                </div>
                <h3 class="text-2xl font-bold text-white mb-2">完整源码授权</h3>

                <!-- 价格 -->
                <div class="flex items-baseline justify-center gap-3 mb-2">
                  <span class="text-2xl text-white/60 line-through">¥1688</span>
                  <span class="text-5xl font-bold text-white">¥1288</span>
                </div>

                <p class="text-emerald-100">省 ¥1000，限前100名</p>
              </div>

              <!-- Features -->
              <div class="p-8">
                <div class="grid gap-6 md:grid-cols-2">
                  <div class="space-y-4">
                    <h4 class="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <UIcon name="i-lucide-package" class="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      源码包含
                    </h4>
                    <div class="space-y-3">
                      <div v-for="feature in purchaseFeatures.source" :key="feature" class="flex items-start gap-3">
                        <UIcon name="i-lucide-check-circle" class="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span class="text-gray-700 dark:text-gray-300">{{ feature }}</span>
                      </div>
                    </div>
                  </div>

                  <div class="space-y-4">
                    <h4 class="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <UIcon name="i-lucide-shield-check" class="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      售后服务
                    </h4>
                    <div class="space-y-3">
                      <div v-for="service in purchaseFeatures.service" :key="service" class="flex items-start gap-3">
                        <UIcon name="i-lucide-check-circle" class="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span class="text-gray-700 dark:text-gray-300">{{ service }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Guarantee Section -->
      <section class="py-16 sm:py-20 bg-emerald-50/50 dark:bg-emerald-900/10">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              购买保障
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300">
              我们对你的投资负责
            </p>
          </div>

          <div class="grid gap-6 md:grid-cols-3">
            <div class="text-center p-6 animate-on-scroll">
              <div class="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <UIcon name="i-lucide-shield-check" class="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">技术服务群</h3>
              <p class="text-gray-600 dark:text-gray-300 text-sm">
                提供技术服务群，承诺保持您的应用正常使用
              </p>
            </div>

            <div class="text-center p-6 animate-on-scroll">
              <div class="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <UIcon name="i-lucide-refresh-cw" class="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">终身免费更新</h3>
              <p class="text-gray-600 dark:text-gray-300 text-sm">
                一次购买永久使用，后续所有功能更新、bug修复全部免费
              </p>
            </div>

            <div class="text-center p-6 animate-on-scroll">
              <div class="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <UIcon name="i-lucide-users" class="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">专属技术社群</h3>
              <p class="text-gray-600 dark:text-gray-300 text-sm">
                加入专属微信群，与其他开发者交流，有问题随时提问
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Contact QR Codes -->
      <section class="py-16 sm:py-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              联系购买
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              扫描二维码添加微信，获取更多详情和技术支持
            </p>

            <!-- 购买流程 -->
            <div class="flex flex-wrap justify-center gap-4 mt-6">
              <div class="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 text-sm">
                <span class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">1</span>
                扫码加微信
              </div>
              <UIcon name="i-lucide-arrow-right" class="h-5 w-5 text-gray-400 hidden sm:block" />
              <div class="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 text-sm">
                <span class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">2</span>
                发送购买意向
              </div>
              <UIcon name="i-lucide-arrow-right" class="h-5 w-5 text-gray-400 hidden sm:block" />
              <div class="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 text-sm">
                <span class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">3</span>
                微信支付 ¥1288
              </div>
              <UIcon name="i-lucide-arrow-right" class="h-5 w-5 text-gray-400 hidden sm:block" />
              <div class="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 text-sm">
                <span class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs font-bold">4</span>
                立即获取源码
              </div>
            </div>

            <p class="text-sm text-gray-500 dark:text-gray-400 mt-4">
              ⏰ 通常 5-30 分钟内响应（工作时间）
            </p>
          </div>

          <div class="grid gap-8 md:grid-cols-2 max-w-4xl mx-auto">
            <div v-for="(qr, index) in qrCodes" :key="qr.title"
                 class="text-center animate-on-scroll"
                 :style="{ animationDelay: `${index * 100}ms` }">
              <div class="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div class="w-40 h-40 mx-auto mb-4 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center overflow-hidden">
                  <img :src="qr.img" :alt="qr.title" class="w-full h-full object-cover rounded-xl" loading="lazy" />
                </div>
                <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {{ qr.title }}
                </h3>
                <p class="text-sm text-gray-600 dark:text-gray-300 mb-1">
                  {{ qr.description }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FAQ -->
      <section class="py-16 sm:py-20 bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-950">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center space-y-4 mb-12 animate-on-scroll">
            <h2 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
              常见问题
            </h2>
            <p class="text-lg text-gray-600 dark:text-gray-300">
              关于源码购买和使用的常见疑问
            </p>
          </div>

          <div class="space-y-4">
            <details v-for="(faq, index) in faqs" :key="faq.question"
                     class="faq-item group animate-on-scroll"
                     :style="{ animationDelay: `${index * 50}ms` }">
              <summary class="faq-summary">
                <span>{{ faq.question }}</span>
                <UIcon name="i-lucide-chevron-down" class="faq-icon" />
              </summary>
              <p class="faq-answer">
                {{ faq.answer }}
              </p>
            </details>
          </div>
        </div>
      </section>

      <!-- Final CTA Section -->
      <section class="py-16 sm:py-20">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            class="rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-500 to-primary-500 px-8 py-12 text-center shadow-xl dark:from-emerald-700 dark:via-emerald-600 dark:to-primary-600 animate-on-scroll"
          >
            <h2 class="text-3xl sm:text-4xl font-bold text-white mb-4">
              现在获取，48小时内开始你的AI产品
            </h2>
            <p class="text-lg text-emerald-50/90 mb-8 max-w-2xl mx-auto">
              不要再浪费时间在基础架构上，用 Fast SaaS 快速上线你的下一个成功产品
            </p>

            <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <UButton
                size="xl"
                color="neutral"
                class="w-full sm:w-auto px-8 py-4 text-lg bg-white text-emerald-600 hover:bg-gray-100"
                :ui="{ rounded: 'rounded-xl' }"
                @click="scrollToPurchase"
              >
                🚀 立即抢购早鸟价 ¥1288
              </UButton>
            </div>

            <p class="text-sm text-emerald-100/80 mt-6">
              原价 ¥1688 · 限前100名 · 技术服务群
            </p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
interface FeatureItem {
  title: string;
  description: string;
  icon: string;
  tags: string[];
}

interface PurchaseFeatures {
  source: string[];
  service: string[];
}

interface QRCode {
  title: string;
  description: string;
  img: string;
}

interface FAQ {
  question: string;
  answer: string;
}

interface PainPoint {
  title: string;
  description: string;
  icon: string;
}

interface ComparisonRow {
  feature: string;
  selfDev: string;
  fastSaas: string;
}

interface Testimonial {
  name: string;
  avatar: string;
  role: string;
  content: string;
}

useHead({
  script: [{ src: 'https://hm.baidu.com/hm.js?4e352b84f489072d16701774556f8816' }],
})

useSeoMeta({
  title: "Fast SaaS - 48小时上线你的AI产品 | Nuxt.js全栈AI SaaS应用脚手架",
  description:
    "Fast SaaS 是基于Nuxt 4构建的全栈TypeScript SaaS AI应用启动模板。完整的用户系统、支付订阅、积分计费、AI大模型集成，¥688早鸟价，48小时上线你的AI产品。",
  ogTitle: "Fast SaaS - 48小时上线你的AI产品",
  ogDescription:
    "完整的AI SaaS应用源码，¥688早鸟价，包含用户管理、订阅计费、积分系统等功能",
  twitterCard: "summary_large_image",
});

const purchaseSection = ref<HTMLElement | null>(null);

const painPoints = computed((): PainPoint[] => [
  {
    title: "从零搭建要2-3个月？",
    description: "用户系统、支付、订阅...每个模块都要从头开发，错过市场窗口期",
    icon: "i-lucide-clock"
  },
  {
    title: "支付系统搞不定？",
    description: "Stripe、Creem、支付宝对接复杂，Webhook处理、订阅续费逻辑让人头大",
    icon: "i-lucide-credit-card"
  },
  {
    title: "不想重复造轮子？",
    description: "每次做新项目都要重复搭建基础设施，浪费大量时间和精力",
    icon: "i-lucide-repeat"
  }
]);

const comparisonData = computed((): ComparisonRow[] => [
  { feature: '用户系统', selfDev: '2-3周', fastSaas: '✓ 开箱即用' },
  { feature: 'OAuth登录', selfDev: '1周', fastSaas: '✓ Google/GitHub' },
  { feature: '支付集成', selfDev: '1-2周', fastSaas: '✓ Stripe/支付宝' },
  { feature: '订阅计费', selfDev: '1-2周', fastSaas: '✓ 完整方案' },
  { feature: '积分系统', selfDev: '1周', fastSaas: '✓ 双积分设计' },
  { feature: 'AI集成', selfDev: '1周', fastSaas: '✓ 所有主流模型' },
  { feature: '管理后台', selfDev: '2-3周', fastSaas: '✓ 完整后台' },
  { feature: '异步任务', selfDev: '1周', fastSaas: '✓ BullMQ' },
]);

const testimonials = computed((): Testimonial[] => [
  {
    name: '独立开发者',
    avatar: '👨‍💻',
    role: '全栈工程师',
    content: '代码质量很高，架构清晰。用这套脚手架一周就上线了我的 AI 应用，比自己从零写省了太多时间。'
  },
  {
    name: '创业者',
    avatar: '🚀',
    role: '连续创业者',
    content: '作为非技术出身，这个脚手架让我也能快速做出 MVP 验证商业想法，大大降低了试错成本。'
  },
  {
    name: '技术负责人',
    avatar: '💼',
    role: '创业公司 CTO',
    content: '团队用这套脚手架快速搭建了内部工具，订阅计费和积分系统都很完善，省了不少开发成本。'
  }
]);

const coreFeatures = computed((): FeatureItem[] => [
  {
    title: "双积分系统",
    description:
      "创新的积分管理模式，支持购买积分（永不过期）和订阅积分（按周期重置）的智能消费策略，优先使用订阅积分，最大化用户价值",
    icon: "i-lucide-coins",
    tags: ["积分管理", "订阅制", "智能消费"],
  },
  {
    title: "订阅计费系统",
    description:
      "完整的订阅管理功能，支持多种定价计划、月付/年付周期、自动续费、订阅取消，集成Stripe、Creem、支付宝支付平台",
    icon: "i-lucide-credit-card",
    tags: ["订阅管理", "自动续费", "多种计划"],
  },
  {
    title: "自定义业务积分消费",
    description:
      "按实际业务操作扣费，如生成图片、使用特定功能等，直接消耗固定积分，简单直观，便于成本控制和定价策略制定",
    icon: "i-lucide-bolt",
    tags: ["按需付费", "成本控制", "灵活定价"],
  },
  {
    title: "AI多种模型调用集成",
    description:
      "支持OpenAI、OpenRouter、火山引擎等多种AI模型调用，用户可根据需求选择不同的模型进行调用，灵活扩展业务功能",
    icon: "lucide:bot-message-square",
    tags: ["AI模型", "调用集成", "多模型支持"],
  },
  {
    title: "完整的异步任务处理机制",
    description:
      "从前端提交耗时任务，到后端自定义任务处理器、图片生成任务的生成压缩图、上传云存储、保存结果、前端轮询查询任务结果全套打通，开箱即用",
    icon: "i-lucide-shield-check",
    tags: ["异步任务", "图片处理", "BullMQ"],
  },
  {
    title: "支付平台集成",
    description:
      "深度集成Creem、Stripe、支付宝支付平台，国内用户可通过支付宝账户实现海外收款，支持订阅支付、积分包购买、Webhook事件处理、支付历史记录等完整的支付流程",
    icon: "i-lucide-banknote",
    tags: ["支付", "Webhook", "财务管理"],
  },
]);

const purchaseFeatures = computed(
  (): PurchaseFeatures => ({
    source: [
      "完整的前后端源代码",
      "数据库脚本",
      "环境配置和部署文档",
      "项目详细介绍文档",
      "架构设计文档",
      "数据库设计文档",
      "核心功能模块设计文档",
    ],
    service: [
      "终身免费更新代码",
      "技术问题支持",
      "一对一部署指导",
      "开发者交流群",
      "代码使用指导",
      "AI应用开发交流",
    ],
  })
);

const qrCodes = computed((): QRCode[] => [
  {
    title: "销售咨询",
    description: "购买源码和商务合作",
    img: "/wechat-qr.jpg"
  },
  {
    title: '关注我们',
    description: '关注我们的微信公众号，获取最新动态和技术支持',
    img: "/wxmp-qr.jpg"
  },
]);

const faqs = computed((): FAQ[] => [
  {
    question: "购买源码后可以用于商业项目吗？",
    answer:
      "可以。购买后您获得永久使用授权，可以用于个人项目或商业项目，无需额外付费。支持多个项目使用，但禁止转售源码。",
  },
  {
    question: "需要什么技术基础才能使用这个源码？",
    answer:
      "需要熟悉Vue.js和SQL基础。如果您了解JavaScript和数据库操作，就可以快速上手。我们提供详细的部署文档和技术支持。",
  },
  {
    question: "售后服务包括哪些内容？",
    answer:
      "包括：30天内的技术问题解答、部署指导、使用说明、bug修复。终身享受免费版本更新，可加入开发者交流群获得持续支持。",
  },
  {
    question: "支持定制开发吗？",
    answer:
      "支持。如果您有特殊需求，我们可以提供定制开发服务。价格根据需求复杂度单独报价，添加定制开发微信咨询。",
  },
  {
    question: "如何获得源码和技术支持？",
    answer:
      "通过微信扫码联系我们，确认购买后立即通过网盘或邮箱发送完整源码。我们会安排专人进行部署指导和技术支持。",
  }
]);

const scrollToPurchase = () => {
  purchaseSection.value?.scrollIntoView({ behavior: "smooth" });
};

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
  background: radial-gradient(
    circle at center,
    rgba(16, 185, 129, 0.25),
    transparent 65%
  );
}

.pain-card {
  @apply rounded-2xl border border-gray-200 bg-white/80 p-6 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900/70;
}

.pain-icon {
  @apply inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400 mb-4;
}

.feature-card {
  @apply rounded-3xl border border-gray-200 bg-white/70 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl dark:border-gray-700 dark:bg-gray-900/70;
}

.feature-icon {
  @apply inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-600 dark:from-emerald-900/60 dark:to-emerald-800/60 dark:text-emerald-200;
}

.faq-item {
  @apply rounded-2xl border border-gray-200 bg-white/80 p-6 shadow-sm transition-all duration-300 hover:border-emerald-200 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900/70;
}

.faq-summary {
  @apply flex cursor-pointer items-center justify-between text-left text-lg font-semibold text-gray-900 dark:text-white;
}

.faq-icon {
  @apply h-5 w-5 text-gray-400 transition-transform duration-300 group-open:rotate-180;
}

.faq-answer {
  @apply mt-4 text-gray-600 dark:text-gray-300 leading-relaxed;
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
  .hero-title {
    @apply text-3xl;
  }

  .hero-subtitle {
    @apply text-base;
  }
}
</style>
