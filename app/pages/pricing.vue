<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950">
    <UContainer class="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl space-y-24 py-12">
      <!-- Header Section -->
      <header class="text-center space-y-8">
        <div class="space-y-4">
          <h1 class="text-4xl sm:text-5xl font-light tracking-tight text-gray-900 dark:text-white">{{ $t("pricingPage.title") }}</h1>
          <p class="text-lg text-gray-600 dark:text-gray-400 max-w-3xl mx-auto font-light">
            {{ $t("pricingPage.subtitle") }}
          </p>
        </div>

        <!-- Billing Toggle -->
        <div class="flex items-center justify-center gap-4">
          <div class="inline-flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
            <button
              :class="[
                'px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                billingCycle === 'monthly' 
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              ]"
              @click="billingCycle = 'monthly'"
            >
              {{ $t("pricingPage.monthly") }}
            </button>
            <button
              :class="[
                'px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                billingCycle === 'yearly' 
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' 
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              ]"
              @click="billingCycle = 'yearly'"
            >
              {{ $t("pricingPage.yearly") }}
            </button>
          </div>
        </div>
      </header>

      <div v-if="isLoading" class="flex justify-center items-center py-12">
        <UIcon
          name="lucide:loader-circle"
          class="animate-spin h-8 w-8 text-primary-500"
        />
      </div>

      <!-- 使用 SubscriptionPlans 组件 -->
      <SubscriptionPlans
        v-else
        :plans="computedPlans"
        :loading="isLoading"
        :loading-states="loadingStates"
        orientation="horizontal"
        @plan-selected="purchaseSubscription"
      />

      <!-- 积分包部分 -->
      <section v-if="creditPackages.length > 0" class="space-y-8">
        <header class="text-center space-y-4">
          <h2 class="text-3xl font-light tracking-tight text-gray-900 dark:text-white">
            {{ $t("pricingPage.creditPackages.title") }}
          </h2>
          <p class="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto font-light">
            {{ $t("pricingPage.creditPackages.subtitle") }}
          </p>
        </header>

        <div v-if="isLoading" class="flex justify-center items-center py-12">
          <UIcon
            name="lucide:loader-circle"
            class="animate-spin h-8 w-8 text-primary-500"
          />
        </div>

        <UPricingPlans v-else :plans="creditPackages" orientation="horizontal">
          <UPricingPlan
            v-for="plan in creditPackages"
            :key="plan.id"
            :title="plan.name"
            :features="[$t('pricingPage.creditPackages.neverExpired')]"
            orientation="horizontal"
            :price="`${getCurrencySymbol(plan.currency || 'USD')}${plan.price}`"
            :tagline="
              $t('pricingPage.creditPackages.withCredits', {
                credits: plan.credits,
              })
            "
            :button="{
              label: $t('pricingPage.creditPackages.buyButton'),
              variant: 'outline',
              block: true,
              loading: loadingStates[plan.id],
              disabled: loadingStates[plan.id],
              onClick: () => purchaseCredits(plan),
            }"
          />
        </UPricingPlans>
      </section>

      <!-- FAQ Section -->
      <section class="space-y-12">
        <header class="text-center space-y-4">
          <div class="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 rounded-full">
            <UIcon
              name="lucide:circle-question-mark"
              class="w-4 h-4 text-primary-600 dark:text-primary-400"
            />
            <span class="text-sm font-medium text-primary-700 dark:text-primary-300">
              {{ $t("pricingPage.creditPackages.badge") }}
            </span>
          </div>
          <h2 class="text-3xl font-light tracking-tight text-gray-900 dark:text-white">{{ $t("pricingPage.faqTitle") }}</h2>
        </header>

        <div class="max-w-4xl mx-auto">
          <div class="grid gap-6 md:grid-cols-2">
            <div
              v-for="(faq, index) in faqs"
              :key="index"
              class="glass-card p-8 hover:shadow-lg transition-all duration-300"
            >
              <div class="space-y-3">
                <h3 class="text-lg font-medium text-gray-900 dark:text-white">
                  {{ faq.question }}
                </h3>
                <p class="text-gray-600 dark:text-gray-400 leading-relaxed font-light">
                  {{ faq.answer }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
// 导入共享类型定义
import type {
  PricingPlan,
  CreditPackage,
  PricingPlansResponse,
  CreditPackagesResponse,
} from "@@/shared/types/billing";

// Import shared formatting utilities
import { getCurrencySymbol } from "@@/shared/utils/format";

// 定义前端显示用的类型
interface DisplayPricingPlan {
  id: number;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: "month" | "year" | "monthly" | "yearly";
  popular: boolean;
  cta: string;
  features: string[];
}

const { t } = useI18n()

const billingCycle = ref<"monthly" | "yearly">("monthly");
const isLoading = ref(true);
const pricingPlans = ref<PricingPlan[]>([]);
const creditPackages = ref<CreditPackage[]>([]);
const loadingStates = ref<Record<string, boolean>>({});

// 计算当前计费周期下应该显示的计划
const computedPlans = computed(() => {
  return pricingPlans.value.filter((plan) => {
    if (billingCycle.value === "monthly") {
      return plan.interval === "month" || plan.interval === "monthly";
    } else {
      return plan.interval === "year" || plan.interval === "yearly";
    }
  });
});

// 使用统一的API工具类
const { $api } = useNuxtApp();

// 获取订阅计划数据
const fetchPricingPlans = async () => {
  try {
    const data = await $api.get<PricingPlansResponse>(
      "/api/subscription/plans"
    );

    pricingPlans.value = data.plans;
  } catch (error) {
    console.error("Failed to fetch pricing plans:", error);
    throw new Error(
      error instanceof Error ? error.message : "Failed to fetch pricing plans"
    );
  }
};

// 获取积分包数据
const fetchCreditPackages = async () => {
  try {
    const data = await $api.get<CreditPackagesResponse>(
      "/api/credits/packages"
    );

    creditPackages.value = data.packages;
  } catch (error) {
    console.error("Failed to fetch credit packages:", error);
    throw new Error(
      error instanceof Error ? error.message : "Failed to fetch credit packages"
    );
  }
};

// 页面加载时获取数据
onMounted(async () => {
  try {
    isLoading.value = true;
    await Promise.all([fetchPricingPlans(), fetchCreditPackages()]);
  } catch (error) {
    // console.error("Failed to load pricing data:", error);
    // // 显示错误消息
    // const toast = useToast();

    // toast.add({
    //   title: t("pricingPage.errors.loadFailed"),
    //   description: t("pricingPage.errors.loadFailedDescription"),
    //   color: "error" as const,
    // });
  } finally {
    isLoading.value = false;
  }
});

// 购买订阅 - 跳转到checkout页面
const purchaseSubscription = async (plan: DisplayPricingPlan) => {
  try {
    // 设置加载状态
    loadingStates.value[plan.id] = true;

    // 跳转到checkout页面，只需传递type和id
    await navigateTo({
      path: '/checkout',
      query: {
        type: 'subscription',
        id: plan.id.toString()
      }
    });
  } catch (error) {
    console.error("Failed to navigate to checkout:", error);
  } finally {
    // 清除加载状态
    loadingStates.value[plan.id] = false;
  }
};

// 购买积分包 - 跳转到checkout页面
const purchaseCredits = async (pkg: CreditPackage) => {
  try {
    // 设置加载状态
    loadingStates.value[pkg.id] = true;

    // 跳转到checkout页面，只需传递type和id
    await navigateTo({
      path: '/checkout',
      query: {
        type: 'credit',
        id: pkg.id.toString()
      }
    });
  } catch (error) {
    console.error("Failed to navigate to checkout:", error);
  } finally {
    // 清除加载状态
    loadingStates.value[pkg.id] = false;
  }
};



const faqs = computed(() => [
  {
    question: t('pricingPage.faqs.upgrade.question'),
    answer: t('pricingPage.faqs.upgrade.answer')
  },
  {
    question: t('pricingPage.faqs.refund.question'),
    answer: t('pricingPage.faqs.refund.answer')
  },
  {
    question: t('pricingPage.faqs.priceIncrease.question'),
    answer: t('pricingPage.faqs.priceIncrease.answer')
  },
  {
    question: t('pricingPage.faqs.hdQuality.question'),
    answer: t('pricingPage.faqs.hdQuality.answer')
  },
  {
    question: t('pricingPage.faqs.traffic.question'),
    answer: t('pricingPage.faqs.traffic.answer')
  }
]);

definePageMeta({
  pageTransition: {
    name: "page",
    mode: "out-in",
  },
});

useHead({
  title: "AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - Fast SaaS",
  meta: [
    { name: 'description', content: 'Choose from our affordable pricing plans for AI photograph and AI template image generation. Get access to high-quality AI photo creation tools with flexible subscription options.' },
    { name: 'keywords', content: 'AI photograph pricing, AI template image pricing, AI photo generator plans, AI image creation costs, AI photography subscription, affordable AI photo tools' },
    { property: 'og:title', content: 'AI Photograph Pricing - Affordable Plans for AI Template Image Generation' },
    { property: 'og:description', content: 'Choose from our affordable pricing plans for AI photograph and AI template image generation.' },
    { property: 'og:type', content: 'website' },
    { name: 'robots', content: 'index, follow' }
  ]
});
</script>
