<template>
  <div class="space-y-6">
    <!-- 加载状态 -->
    <div v-if="loading" class="flex justify-center items-center py-12">
      <UIcon name="lucide-arrow-path" class="animate-spin h-8 w-8 text-primary-500" />
    </div>

    <!-- 计划展示 -->
    <UPricingPlans v-else :scale="true" :orientation="orientation">
      <UPricingPlan
        v-for="plan in displayPlans"
        :key="plan.id"
        :title="plan.name"
        :description="plan.description"
        :price="`${getCurrencySymbol(plan.currency || 'USD')}${plan.price}`"
        :billing-cycle="`/${getIntervalText(plan.interval)}`"
        :features="getPlanFeatures(plan)"
        :tagline="plan.creditsIncluded ? `${$t('pricingPage.creditsIncluded')} ${plan.creditsIncluded} ${$t('pricingPage.credits')}` : undefined"
        :badge="getPlanBadge(plan)"
        :highlight="plan.popular"
        :scale="plan.popular"
        :orientation="orientation"
        :button="{
          label: getButtonText(plan),
          variant: getButtonVariant(plan),
          color: getButtonColor(plan),
          block: true,
          loading: loadingStates[plan.id] || false,
          disabled: isCurrentPlan(plan) || loadingStates[plan.id] || false,
          onClick: () => handlePlanClick(plan)
        }"
        :class="{
          'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20': isCurrentPlan(plan),
          'ring-2 ring-green-500 bg-green-50 dark:bg-green-900/20': isSelectedPlan(plan)
        }"
      />
    </UPricingPlans>

    <!-- 变更摘要 - 固定在页面底部，确保用户能看到 -->
    <div v-if="selectedPlanId && !isCurrentPlan(getSelectedPlan())" class="fixed bottom-5 left-0 right-0 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/90 dark:to-indigo-900/90 rounded-t-xl p-6 border-t border-blue-200 dark:border-blue-800 shadow-lg z-50 animate-slide-up">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex-1 mr-6">
          <div class="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
            {{ $t('subscription.planChangeConfirm') }}
          </div>
          <div class="text-base text-blue-700 dark:text-blue-300 mb-1">
            {{ getChangeSummary() }}
          </div>
          <div class="text-sm text-blue-600 dark:text-blue-400">
            <Icon name="lucide-info" class="w-4 h-4 inline mr-1" />
            {{ $t('subscription.planChangeDescription') }}
          </div>
        </div>
        <UButton
          size="lg"
          color="primary"
          :loading="confirming"
          class="whitespace-nowrap"
          @click="confirmChange"
        >
          {{ $t('subscription.confirmChange') }}
        </UButton>
        <UButton
          size="lg"
          color="neutral"
          :disabled="confirming"
          class="whitespace-nowrap"
          @click="cancelChange"
        >
          {{ $t('common.cancel') }}
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PricingPlan } from '@@/shared/types/billing'

// 定义显示用的计划类型（兼容pricing页面）
interface DisplayPricingPlan extends PricingPlan {
  features: string[] // 确保features是数组类型
}
import { getCurrencySymbol } from '@@/shared/utils/format'

// Props
interface Props {
  plans: (PricingPlan | DisplayPricingPlan)[]
  currentPlanId?: number
  selectedPlanId?: number | null
  loading?: boolean
  loadingStates?: Record<string, boolean>
  orientation?: 'horizontal' | 'vertical'
  confirming?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  currentPlanId: undefined,
  selectedPlanId: null,
  loading: false,
  loadingStates: () => ({}),
  orientation: 'horizontal',
  confirming: false
})

// Emits
interface Emits {
  (e: 'plan-selected', plan: PricingPlan | DisplayPricingPlan): void
  (e: 'confirm-change'): void
  (e: 'cancel-change'): void
}

const emit = defineEmits<Emits>()

// 计算属性
const displayPlans = computed(() => {
  return props.plans.map(plan => ({
    ...plan,
    // 确保价格是字符串格式
    price: String(plan.price || '0')
  }))
})

// 获取选中的计划
const getSelectedPlan = (): PricingPlan | DisplayPricingPlan | undefined => {
  return props.plans.find(plan => plan.id === props.selectedPlanId)
}

// 判断是否为当前计划
const isCurrentPlan = (plan: PricingPlan | DisplayPricingPlan): boolean => {
  return plan.id === props.currentPlanId
}

// 判断是否为选中计划
const isSelectedPlan = (plan: PricingPlan | DisplayPricingPlan): boolean => {
  return plan.id === props.selectedPlanId
}

// 获取计划功能列表
const getPlanFeatures = (plan: PricingPlan | DisplayPricingPlan): string[] => {
  if (!plan.features) return []
  try {
    return typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features
  } catch {
    return []
  }
}

// 获取计费周期文本
const getIntervalText = (interval: string): string => {
  // 定义显示用的计划类型（兼容pricing页面）
interface DisplayPricingPlan extends PricingPlan {
  features?: string[] // 确保features是数组类型
}

const intervalMap: Record<string, string> = {
    'month': $t('pricingPage.monthly'),
    'monthly': $t('pricingPage.monthly'),
    'year': $t('pricingPage.yearly'),
    'yearly': $t('pricingPage.yearly')
  }
  return intervalMap[interval] || interval
}

// 获取计划标签
const getPlanBadge = (plan: PricingPlan | DisplayPricingPlan): string | undefined => {
  if (isCurrentPlan(plan)) {
    return $t('pricingPage.currentPlan')
  }
  if (plan.popular && !isSelectedPlan(plan)) {
    return $t('pricingPage.popular')
  }
  return undefined
}

// 获取按钮文本
const getButtonText = (plan: PricingPlan | DisplayPricingPlan): string => {
  if (isCurrentPlan(plan)) {
    return $t('pricingPage.currentPlan')
  }
  if (isSelectedPlan(plan)) {
    return $t('pricingPage.confirmChange')
  }

  return $t('pricingPage.selectPlan')
}

// 获取按钮变体
const getButtonVariant = (plan: PricingPlan | DisplayPricingPlan): string => {
  if (isCurrentPlan(plan)) {
    return 'outline'
  }
  if (isSelectedPlan(plan)) {
    return 'solid'
  }
  return 'outline'
}

// 获取按钮颜色
const getButtonColor = (plan: PricingPlan | DisplayPricingPlan): string => {
  if (isCurrentPlan(plan)) {
    return 'gray'
  }
  if (isSelectedPlan(plan)) {
    return 'success'
  }
  return 'primary'
}

// 获取变更摘要
const getChangeSummary = (): string => {
  const currentPlan = props.plans.find(p => p.id === props.currentPlanId)
  const selectedPlan = getSelectedPlan()

  if (!currentPlan || !selectedPlan) return ''



  let summary = `${$t('subscription.fromPlan')} ${currentPlan.name} ${$t('subscription.toPlan')} ${selectedPlan.name}`

  return summary
}

// 处理计划点击
const handlePlanClick = (plan: PricingPlan | DisplayPricingPlan) => {
  if (isCurrentPlan(plan)) {
    return // 不能选择当前计划
  }
  emit('plan-selected', plan)
}

// 确认变更
const confirmChange = () => {
  emit('confirm-change')
}

const cancelChange = () => {
  emit('cancel-change')
}
</script>