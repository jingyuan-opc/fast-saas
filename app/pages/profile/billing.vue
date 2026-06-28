<template>
  <div class="space-y-6">
    <!-- 页面标题 -->
    <div class="p-5">
      <div class="flex items-center justify-between">
        <div>
          <p class="text-xl font-bold text-gray-900 dark:text-white">{{ $t('billing.subtitle') || '查看和管理您的所有账单记录' }}</p>
        </div>
        <UButton icon="lucide:refresh-ccw" variant="ghost" :loading="loading" @click="loadBillingData"
          class="hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-200">
          {{ $t('common.refresh') }}
        </UButton>
      </div>
    </div>
    <div class="glass-card overflow-x-auto">
      <div style="min-width:800px">
        <!-- Loading State -->
        <div v-if="loading" class="flex justify-center items-center h-80">
          <UIcon name="lucide:loader-circle" class="animate-spin text-5xl text-gray-400" />
        </div>


        <!-- Billing Data -->
        <div v-else-if="billingData?.items?.length > 0" class="p-6">
          <div>
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700">
                  <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      {{ $t('billing.date') }}
                    </span>
                  </th>

                  <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      {{ $t('billing.amount') }}
                    </span>
                  </th>
                  <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      {{ $t('billing.provider') }}
                    </span>
                  </th>
                  <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      {{ $t('billing.status') }}
                    </span>
                  </th>
                   <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      orderNo
                    </span>
                  </th>
                  <th class="text-left pb-4">
                    <span class="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                      {{ $t('billing.description') }}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                <tr v-for="invoice in billingData?.items" :key="invoice.id"
                  class="group transition-colors duration-200 hover:bg-gray-50 dark:hover:bg-gray-800/30">
                  <td class="py-4">
                    <span class="text-sm text-gray-600 dark:text-gray-400 font-medium">{{
                      formatDate(invoice.createdAt, false) }}</span>
                  </td>

                  <td class="py-4">
                    <span class="text-base font-semibold text-gray-900 dark:text-white">
                      {{ getCurrencySymbol(invoice.currency) }}{{ invoice.amount }}
                    </span>
                  </td>
                  <td class="py-4">
                    <span class="text-sm text-gray-600 dark:text-gray-400">{{ invoice.provider }}</span>
                  </td>

                  <td class="py-4">
                    <UBadge :color="getStatusColor(invoice.status)" variant="subtle" size="sm" class="font-medium">
                      {{ invoice.status }}
                    </UBadge>
                  </td>
                  <td class="py-4">
                    <span class="text-sm text-gray-600 dark:text-gray-400">{{ invoice.orderNo }}</span>
                  </td>
                  <td class="py-4">
                    <span class="text-sm text-gray-600 dark:text-gray-400">{{ invoice.note }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-16 px-6">
          <div class="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-4">
            <UIcon name="lucide:receipt" class="w-8 h-8 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 class="text-base font-semibold text-gray-900 dark:text-white mb-2">
            {{ $t('billing.empty') || '暂无账单记录' }}
          </h3>
          <p class="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
            {{ $t('billing.emptyDesc') || '当您购买套餐或积分后，账单记录将显示在这里。' }}
          </p>
        </div>

        <!-- Pagination -->
        <div v-if="!loading && totalPages > 1"
          class="flex items-center justify-center p-6 border-t border-gray-200 dark:border-gray-700">
          <UPagination v-model:page="page" :total="pagination.totalCount" size="lg" @update:page="onPageChange"
            show-last show-first />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PaginatedResult } from '@@/shared/types/page'
import type { BillingHistoryItem } from '@@/shared/types/billing'
// Import shared formatting utilities
import { formatDate, getCurrencySymbol } from '@@/shared/utils/format'

definePageMeta({
  layout: 'profile'
})

const { $api } = useNuxtApp()
const loading = ref(true)

const page = ref(1)
const perPage = 10


// State for billing data
const billingData = ref<PaginatedResult<BillingHistoryItem> | null>(null)
const error = ref<string | null>(null)

// Load billing data from API
const loadBillingData = async () => {
  try {
    loading.value = true
    error.value = null

    const response = await $api.get<PaginatedResult<BillingHistoryItem>>('/api/billing/history', {
      query: {
        page: page.value,
        size: perPage
      }
    })

    billingData.value = response
  } catch (err: any) {
    console.error('Error loading billing data:', err)
    error.value = err.message || 'Failed to load billing data'

  } finally {
    loading.value = false
  }
}

// Load data on component mount and when filters change
onMounted(() => {
  loadBillingData()
})

const onPageChange = (num: number) => {
  page.value = num
  loadBillingData()
}



// Get status color for badge
const getStatusColor = (status: string) => {
  switch (status) {
    case 'succeeded':
      return 'primary'
    case 'pending':
      return 'warning'
    case 'failed':
      return 'error'
    case 'canceled':
      return 'neutral'
    case 'refunded':
      return 'neutral'
    default:
      return 'neutral'
  }
}

// Computed properties for pagination
const pagination = computed(() => billingData.value?.pagination)
const totalPages = computed(() => pagination.value?.totalPages || 0)
const startIndex = computed(() => pagination.value?.startIndex || 0)
const endIndex = computed(() => pagination.value?.endIndex || 0)


</script>
