<template>
  <div class="space-y-6">
    <!-- 页面标题 -->
    <div class="p-5">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xl font-bold text-gray-900 dark:text-white">{{ $t('subscription.subtitle') }}</p>
        </div>
        <UButton
          variant="ghost"
          size="md"
          icon="lucide:refresh-ccw"
          :loading="loading"
          @click="loadSubscriptionData"
          class="transition-all duration-200 hover:shadow-md"
        >
          {{ $t('common.refresh') || '刷新' }}
        </UButton>
      </div>
    </div>

    <!-- 当前订阅状态 -->
    <div v-if="currentSubscription" class="glass-card p-6 transition-all duration-300 hover:shadow-md">
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
          {{ $t('subscription.currentSubscription') || '当前订阅' }}
        </h3>
        <UBadge :color="getStatusColor(currentSubscription.status)" variant="soft">
          {{ getStatusText(currentSubscription.status) }}
        </UBadge>
      </div>

      <div class="space-y-6">
        <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
          <!-- 已取消订阅状态显示 -->
          <div v-if="currentSubscription?.status === 'canceled'" class="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-100 dark:border-amber-800">
            <div class="flex items-center space-x-2 mb-2">
              <UIcon name="lucide:alert-circle" class="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h5 class="font-medium text-gray-900 dark:text-white">{{ $t('subscription.canceledDetails.statusDescription') }}</h5>
            </div>
            <p class="text-sm text-gray-500 dark:text-gray-400 pl-7">{{ $t('subscription.canceledDetails.continueUsing') }}</p>
          </div>

          <div class="flex items-start justify-between mb-6">
            <div>
              <h4 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {{ currentSubscription?.plan?.name || '未知计划' }}
              </h4>
              <p class="text-gray-700 dark:text-gray-300">
                {{ currentSubscription?.plan?.description || '' }}
              </p>
            </div>
            <div class="text-right">
              <div class="text-2xl font-bold text-gray-900 dark:text-white">
                {{ getCurrencySymbol(currentSubscription?.plan?.currency || 'USD') }}{{ currentSubscription?.plan?.price
                  || 0 }}
              </div>
              <div class="text-sm text-gray-500 dark:text-gray-400">
                /{{ getIntervalText(currentSubscription?.plan?.interval) }}
              </div>
            </div>
          </div>

          <!-- 积分使用进度条 -->
          <div class="mt-6">
            <div class="flex justify-between items-center mb-2">
              <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
                {{ $t('subscription.creditUsage') || '积分使用情况' }}
              </span>
              <span class="text-sm font-medium text-gray-500 dark:text-gray-400">
                {{ currentSubscription?.creditsUsed || 0 }} / {{ currentSubscription?.plan?.creditsIncluded || 0 }}
              </span>
            </div>
            <UProgress :model-value="currentSubscription?.creditsUsed" :max="currentSubscription?.plan?.creditsIncluded" size="md" :color="getUsageProgressColor(currentSubscription?.usagePercentage || 0)"  />
          </div>



          <div class="space-y-4 mt-6">
            <div class="flex items-center space-x-3">
              <div class="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <UIcon name="lucide:calendar-range" class="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div class="flex-1">
                <div class="text-sm text-gray-500 dark:text-gray-400">{{ $t('subscription.currentPeriod') || '当前周期' }}
                </div>
                <div class="font-medium text-gray-900 dark:text-white">{{
                  formatDate(currentSubscription?.currentPeriodStart) }}</div>
              </div>
            </div>

            <div v-if="currentSubscription?.nextBillingDate" class="flex items-center space-x-3">
              <div class="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <UIcon name="lucide:calendar-range" class="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div class="flex-1">
                <div class="text-sm text-gray-500 dark:text-gray-400">
                  {{ currentSubscription?.status === 'canceled' 
                    ? $t('subscription.canceledDetails.endingDate') 
                    : $t('subscription.nextBillingDate') 
                  }}
                </div>
                <div class="font-medium text-gray-900 dark:text-white">{{
                  formatDate(currentSubscription?.nextBillingDate) }}</div>
                <div class="text-xs text-gray-400">
                  ({{ currentSubscription?.status === 'canceled' 
                    ? getEndingText(currentSubscription?.nextBillingDate) 
                    : $t('subscription.changeEffectiveDate') 
                  }})
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6 border border-gray-100 dark:border-gray-700 mt-20">
        <h5 class="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 uppercase tracking-wider">
          {{ $t('subscription.actions') || '订阅操作' }}
        </h5>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <!-- <UButton color="primary" variant="solid" size="lg" icon="lucide:refresh-ccw"
            class="transition-all duration-200 hover:shadow-lg" @click="openChangePlanModal">
            {{ $t('subscription.changePlan') || '更改计划' }}
          </UButton> -->

          <UButton v-if="currentSubscription.status === 'active'||currentSubscription.status === 'expired'" color="error" variant="outline" size="lg"
            icon="lucide:circle-x" class="transition-all duration-200 hover:bg-error/10" @click="openCancelModal">
            {{ $t('subscription.cancelSubscription') || '取消订阅' }}
          </UButton>

          <UButton v-if="currentSubscription.status === 'canceled'" color="success" variant="solid" size="lg"
            icon="lucide:refresh-ccw" :loading="reactivating" class="transition-all duration-200 hover:shadow-lg"
            @click="navigateToPricing">
            {{ $t('subscription.reactivateSubscription') || '重新订阅' }}
          </UButton>
        </div>
      </div>
    </div>

    <!-- 无订阅提示 -->
    <UCard v-else class="p-10 text-center transition-all duration-300 hover:shadow-md">
      <UIcon name="lucide:credit-card" class="w-20 h-20 text-gray-400 mx-auto mb-6" />
      <h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-3">
        {{ $t('subscription.noActiveSubscription') || '暂无活跃订阅' }}
      </h3>
      <p class="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
        {{ $t('subscription.noSubscriptionDescription') || '选择一个适合您的订阅计划，解锁更多功能和积分。' }}
      </p>
      <UButton color="primary" size="lg" class="transition-all duration-200 hover:shadow-lg" @click="navigateToPricing">
        {{ $t('subscription.viewPricingPlans') || '查看定价计划' }}
      </UButton>
    </UCard>

    <!-- 更改计划模态框 -->
    <UModal v-model:open="showChangePlanModal" :title="$t('subscription.changePlan') || '更改订阅计划'" :close="{
      color: 'primary',
      variant: 'outline',
      class: 'rounded-full'
    }" >
      <UButton label="Open" color="neutral" variant="subtle" class="hidden" />

      <template #body>
        <div class=" shadow-lg overflow-auto">
            <!-- 使用 SubscriptionPlans 组件 -->
            <SubscriptionPlans :plans="availablePlans" :current-plan-id="currentSubscription?.planId"
              :selected-plan-id="selectedPlanId" :loading="plansLoading" :loading-states="planLoadingStates"
              :confirming="changingPlan" orientation="vertical" @plan-selected="handlePlanSelection"
              @confirm-change="confirmChangePlan" @cancel-change="handleCancelChange" />


            <!-- 底部操作按钮 -->
            <div class="flex justify-end pt-8 border-t border-gray-200 dark:border-gray-700">
              <UButton variant="outline" size="lg"
                class="transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                @click="showChangePlanModal = false">
                {{ $t('common.cancel') || '取消' }}
              </UButton>
            </div>
        
        </div>
      </template>
    </UModal>

    <!-- 取消订阅模态框 -->
    <UModal v-model:open="showCancelModal" size="lg" :title="$t('subscription.cancelSubscription') || '取消订阅'" :close="{
      color: 'primary',
      variant: 'outline',
      class: 'rounded-full'
    }">
      <UButton label="Open" color="neutral" variant="subtle" class="hidden" />

      <template #body>
        <div class="p-6 rounded-xl shadow-lg overflow-auto">
        
   
          <div class="mb-6">
            <UFormField :label="$t('subscription.cancelReason')">
              <UTextarea v-model="cancelReason" :placeholder="$t('subscription.cancelReasonPlaceholder')" rows="3" class="rounded-lg" />
            </UFormField>
          </div>
          <div class="flex justify-end space-x-3">
            <UButton variant="outline" class="transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              @click="showCancelModal = false">
              {{ $t('common.keepSubscription') || '保留订阅' }}
            </UButton>
            <UButton color="error" :loading="loading" class="transition-all duration-200 hover:shadow-lg"
              @click="confirmCancel">
              {{ $t('subscription.confirmCancel') || '确认取消' }}
            </UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

// Import shared formatting utilities
import { formatDate, getCurrencySymbol } from '@@/shared/utils/format'
// Import shared types
import type { PricingPlan } from '@@/shared/types/billing'
// @ts-nocheck
// 页面元数据
definePageMeta({
  layout: 'profile'
})

// 响应式数据
const loading = ref(false)
const reactivating = ref(false)
const changingPlan = ref(false)
const showChangePlanModal = ref(false)
const showCancelModal = ref(false)
const selectedPlanId = ref<number | null>(null)
const cancelReason = ref('')
const plansLoading = ref(false)
const availablePlans = ref<PricingPlan[]>([])

// 使用 $api 客户端
const { $api } = useNuxtApp()

// 导入 useToast
const toast = useToast()

// API 数据
const currentSubscription = ref<any>(null)

// 计算属性：计划加载状态
const planLoadingStates = computed(() => {
  return selectedPlanId.value ? { [selectedPlanId.value]: changingPlan.value } : {}
})

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    active: 'primary',
    trial: 'warning',
    canceled: 'error',
    expired: 'warning'
  }
  return colors[status] || 'neutral'
}

const getStatusText = (status: string) => {
  const texts: Record<string, string> = {
    active: $t('subscription.status.active'),
    trial: $t('subscription.status.trial'),
    canceled: $t('subscription.status.canceled'),
    expired: $t('subscription.status.past_due'),

  }
  return texts[status] ||status
}

const getUsageProgressColor = (percentage: number) => {
  if (percentage >= 100) return 'error'
  if (percentage >= 70) return 'warning'
  return 'primary'
}

// 获取订阅计划功能列表
const getPlanFeatures = (plan?: any): string[] => {
  if (!plan?.features) return []
  try {
    return typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features
  } catch {
    return []
  }
}

// 获取计费周期文本
const getIntervalText = (interval: string): string => {
  const intervalMap: Record<string, string> = {
    'month': $t('subscription.interval.month'),
    'monthly': $t('subscription.interval.monthly'),
    'year': $t('subscription.interval.year'),
    'yearly': $t('subscription.interval.yearly')
  }
  return intervalMap[interval] || interval
}

// 计算订阅结束日期的天数
const getDaysUntilEnd = (endDateStr: string): number => {
  if (!endDateStr) return 0
  
  const endDate = new Date(endDateStr)
  const today = new Date()
  // 将两个日期都设置为当天的0点，只比较日期部分
  today.setHours(0, 0, 0, 0)
  endDate.setHours(0, 0, 0, 0)
  
  const diffTime = Math.abs(endDate.getTime() - today.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// 获取结束天数文本
const getEndingText = (endDateStr: string): string => {
  const days = getDaysUntilEnd(endDateStr)
  if (days <= 0) {
    return $t('subscription.canceledDetails.endingToday')
  }
  return $t('subscription.canceledDetails.endingIn', { days })
}


// 方法
const navigateToPricing = () => {
  navigateTo('/pricing')
}

const openChangePlanModal = async () => {
  showChangePlanModal.value = true
  selectedPlanId.value = null // 重置选择
  // 加载可用的订阅计划
  await loadAvailablePlans()
}

// 加载可用的订阅计划
const loadAvailablePlans = async () => {
  try {
    plansLoading.value = true
    const data = await $api.get<any>('/api/subscription/plans')
    availablePlans.value = data.plans || []
  } catch (error) {
    console.error('Failed to load available plans:', error)
    toast.add({
      title: $t('subscription.loadPlansFailed'),
      description: $t('subscription.loadPlansError'),
      color: 'error'
    })
  } finally {
    plansLoading.value = false
  }
}

// 处理计划选择
const handlePlanSelection = (plan: any) => {
  selectedPlanId.value = plan.id
}

// 处理取消变更
const handleCancelChange = () => {
  selectedPlanId.value = null
  showChangePlanModal.value = false
}

// 确认变更计划
const confirmChangePlan = async () => {
  if (!selectedPlanId.value || selectedPlanId.value === currentSubscription.value?.planId) {
    return
  }

  changingPlan.value = true
  try {
    await $api.post('/api/subscription/change-plan', {
      planId: selectedPlanId.value,
      prorationMode: 'proration-none'
    })

    toast.add({
      title: $t('subscription.planChangeSuccess'),
      description: $t('subscription.planChangeDescription'),
      color: 'success'
    })

    // 重新加载订阅数据
    await loadSubscriptionData()

    // 关闭模态框
    showChangePlanModal.value = false
    selectedPlanId.value = null
  } catch (error: any) {
    console.error('Failed to change plan:', error)

  } finally {
    changingPlan.value = false
  }
}

const openCancelModal = () => {
  showCancelModal.value = true
}

const confirmCancel = async () => {
  const toast = useToast()
  loading.value = true
  try {
    await $api.post('/api/subscription/cancel', {
      reason: cancelReason.value
    })

    toast.add({
      title: $t('subscription.cancelSuccess'),
      description: $t('subscription.cancelDescription'),
      color: 'success'
    })

    // 增强数据刷新逻辑，确保完全重新获取最新数据
    await loadSubscriptionData()
    
    // 关闭模态框并重置表单
    showCancelModal.value = false
    cancelReason.value = ''
  
  } finally {
    loading.value = false
  }
}



const loadSubscriptionData = async () => {
  try {
    loading.value = true
    const subscription = await $api.get<any>('/api/subscription/current')
    currentSubscription.value = subscription
  } finally {
    loading.value = false
  }
}

// 监听模态框关闭，重置状态
watch(showChangePlanModal, (newValue) => {
  if (!newValue) {
    selectedPlanId.value = null
  }
})

// 初始加载数据
onMounted(async () => {
  await loadSubscriptionData()
})
</script>