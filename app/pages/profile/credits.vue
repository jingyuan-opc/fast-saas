<template>
  <div class="my-4">
    <!-- 页面标题 -->
    <div class="p-5">
          <p class="text-xl font-bold text-gray-900 dark:text-white">{{ $t('credits.pageSubtitle') }}</p>
    </div>

    <!-- 积分余额概览 -->
    <div class="glass-card mb-8 overflow-hidden hover:shadow-md transition-shadow duration-300">
      <div v-if="loading" class="flex items-center justify-center py-16">
        <UIcon name="i-lucide-loader-circle" class="size-14 animate-spin text-primary-500" />
      </div>

      <div v-else class="space-y-6 p-6">
        <!-- 总积分显示 -->
        <div class="bg-gradient-to-r from-primary-500 to-primary-600 rounded-xl p-8 text-white shadow-lg">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="text-sm font-medium opacity-90 mb-2">{{ $t('credits.totalBalance') }}</h4>
              <div class="text-4xl sm:text-5xl font-bold tracking-tight">{{ formatNumber(creditAccount?.account?.totalBalance) || 0 }}</div>
            </div>
          </div>
        </div>

        <!-- 积分分布统计 -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <!-- 订阅积分 -->
          <div class="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6">
            <div class="flex items-start justify-between">
              <div>
                <div class="text-sm text-blue-600 dark:text-blue-400 font-medium mb-2">
                  {{ $t('credits.subscriptionCredits') }}
                </div>
                <div class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                  {{ formatNumber(creditAccount?.account?.subscriptionBalance) || 0 }}
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {{ $t('credits.fromSubscription') }}
                </div>
              </div>
             
            </div>
          </div>

          <!-- 购买积分 -->
          <div class="bg-green-50 dark:bg-green-900/20 rounded-xl p-6 border border-green-100 dark:border-green-800/30">
            <div class="flex items-start justify-between">
              <div>
                <div class="text-sm text-green-600 dark:text-green-400 font-medium mb-2">
                  {{ $t('credits.purchasedCredits') }}
                </div>
                <div class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                  {{ formatNumber(creditAccount?.account?.purchasedBalance) || 0 }}
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {{ $t('credits.prepaidPackages') }}
                </div>
              </div>
             
            </div>
          </div>
        </div>

  
      </div>
    </div>

    <!-- 快速操作 -->
    <div class="flex flex-wrap gap-4 mb-8 justify-center">
      <UButton color="primary" icon="lucide:circle-plus" to="/pricing" class="text-base px-6 py-3">
        {{ $t('credits.purchaseCredits') }}
      </UButton>
      <UButton variant="outline" icon="lucide:refresh-ccw" :loading="refreshing" class="text-base px-6 py-3" @click="refreshData">
        {{ $t('common.refresh') }}
      </UButton>
    </div>



    <!-- 积分交易记录 -->
    <UCard class="shadow-sm py-4 hover:shadow-md transition-shadow duration-300 overflow-x-auto" >
      <div >
        <div class="flex items-center justify-between mb-8">
          <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
            {{ $t('credits.transactionHistory') }}
          </h3>
        </div>

        <!-- 过滤选项 -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          <UFormField :label="$t('credits.type')">
            <USelectMenu
              v-model="filters.type"
              :items="typeOptions"
              value-key="value"
              :placeholder="$t('credits.allTypes')"
              @change="loadTransactions"

            />
          </UFormField>

          <UFormField :label="$t('credits.startDate')">
            <UInput
              v-model="filters.startDate"
              type="date"
              @change="loadTransactions"
            />
          </UFormField>

          <UFormField :label="$t('credits.endDate')">
            <UInput
              v-model="filters.endDate"
              type="date"
              @change="loadTransactions"
            />
          </UFormField>
        </div>

        <!-- 交易记录列表 -->
        <div v-if="transactionsLoading" class="flex items-center justify-center py-16">
          <UIcon name="i-lucide-loader-circle" class="size-14 animate-spin text-primary-500" />
        </div>

        <div v-else-if="transactions && transactions.items && transactions.items.length > 0" class="space-y-3">
          <div
            v-for="transaction in transactions.items"
            :key="transaction.id"
            class="w-full flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-300 hover:shadow-sm"
          >
            <div class="flex min-w-0  items-center space-x-5">
  
              <div class="flex-1 min-w-0 ">
                <div class="font-medium text-gray-900 dark:text-white truncate">
                  {{ transaction.description }}
                </div>
                <div class="text-sm text-gray-500 dark:text-gray-400">
                  {{ formatDate(transaction.createdAt) }} • {{ transaction.source }}
                </div>
              </div>
            </div>

            <div class="text-right">
              <div class="font-bold text-lg" :class="getAmountClass(transaction.amount)">
                {{formatAmount(transaction.amount,true) }}
              </div>
            </div>
          </div>

          <!-- 分页 -->
          <div v-if="transactions.pagination && transactions.pagination.totalPages > 1" class="flex items-center justify-center mt-10">
            <UPagination
              v-model="currentPage"
              :total="transactions.pagination.totalPages"
              color="primary"
              @update:page="loadTransactions"
            />
          </div>
        </div>

        <div v-else class="text-center py-16">
          <UIcon name="lucide:receipt" class="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
          <h4 class="text-xl font-medium text-gray-900 dark:text-white mb-3">
            {{ $t('credits.noTransactions') }}
          </h4>

        </div>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'


// Import shared formatting utilities
import { formatDate, formatAmount, formatNumber } from '@@/shared/utils/format'

// @ts-nocheck
// 页面元数据
definePageMeta({
  layout: 'profile',
    path: '/profile'
})

// 响应式数据
const loading = ref(true)
const transactionsLoading = ref(false)

const refreshing = ref(false)

const creditAccount = ref<any>(null)
const transactions = ref<any>(null)

const currentPage = ref(1)

const filters = ref({
  type: 'all',
  startDate: '',
  endDate: ''
})

// 使用 $api 客户端
const { $api } = useNuxtApp()

// 过滤选项
const typeOptions = computed(() => [
  { label: $t('credits.allTypes'), value: 'all' },
  { label: $t('credits.earned'), value: 'in' },
  { label: $t('credits.spent'), value: 'out' },
  { label: $t('credits.expired'), value: 'expired' }
])

// 导入 useToast
const toast = useToast()

const getAmountClass = (amount: number) => {
  return amount >= 0
    ? 'text-green-600 dark:text-green-400'
    : 'text-red-600 dark:text-red-400'
}

const getTransactionBgClass = (type: string) => {
  const classes: Record<string, string> = {
    earned: 'bg-green-100 dark:bg-green-900/30',
    spent: 'bg-red-100 dark:bg-red-900/30',
    expired: 'bg-gray-100 dark:bg-gray-900/30'
  }
  return classes[type] || 'bg-gray-100 dark:bg-gray-900/30'
}

// 方法
const loadCreditAccount = async () => {
  try {
    const data = await $api.get<any>('/api/credits/account')
    creditAccount.value = data
  } catch (error: any) {
    console.error('Failed to load credit account:', error)
    toast.add({
      title: $t('common.error'),
      description: error?.message || $t('credits.loadAccountError'),
      color: 'error'
    })
  }
}


const loadTransactions = async () => {
  try {
    transactionsLoading.value = true
    const params: any = {
      page: currentPage.value,
      limit: 10
    }

    if (filters.value.type) params.type = filters.value.type
    if (filters.value.startDate) params.startDate = filters.value.startDate
    if (filters.value.endDate) params.endDate = filters.value.endDate

    const data = await $api.get<any>('/api/credits/transactions', {query:params})
    transactions.value = data
  } catch (error: any) {
    console.error('Failed to load transactions:', error)
    toast.add({
      title: $t('common.error'),
      description: error?.message || $t('credits.loadTransactionsError'),
      color: 'error'
    })
  } finally {
    transactionsLoading.value = false
  }
}





const refreshData = async () => {
  refreshing.value = true
  try {
    await Promise.all([
      loadCreditAccount(),
      loadTransactions()
    ])
    toast.add({
      title: $t('common.refreshSuccess'),
      description: $t('common.dataUpdated'),
      color: 'success'
    })
  } catch (error) {
    console.error('Failed to refresh data:', error)
  } finally {
    refreshing.value = false
  }
}

// 初始加载数据
onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([
      loadCreditAccount(),
      loadTransactions()
    ])
  } finally {
    loading.value = false
  }
})
</script>
