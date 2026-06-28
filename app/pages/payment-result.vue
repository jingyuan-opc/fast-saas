<template>
  <div class="bg-gray-50 dark:bg-gray-950 py-12 my-8">
    <UContainer class="max-w-2xl mx-auto">
      <!-- Initial loading state -->
      <div v-if="isChecking" class="flex justify-center items-center py-24">
        <div class="text-center space-y-4">
          <UIcon name="lucide:loader-circle" class="animate-spin h-16 w-16 text-primary-500 mx-auto" />
          <h2 class="text-2xl font-semibold text-gray-900 dark:text-white">
            {{ $t('paymentResult.checkingStatus') }}
          </h2>
          <p class="text-gray-600 dark:text-gray-400">
            {{ $t('paymentResult.pleaseWait') }}
          </p>
        </div>
      </div>

      <!-- Pending state - Still waiting for payment -->
      <div v-else-if="paymentState.status === 'pending' && !hasError"
        class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-8">
        <div class="text-center space-y-6">
          <div
            class="inline-flex items-center justify-center w-20 h-20 bg-warning-100 dark:bg-warning-900/20 rounded-full">
            <UIcon name="lucide:clock" class="h-10 w-10 text-warning-600 dark:text-warning-400" />
          </div>
          <div>
            <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              {{ $t('paymentResult.paymentPending') }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400">
              {{ $t('paymentResult.paymentPendingDesc') }}
            </p>
          </div>


          <!-- Manual refresh button -->
          <UButton variant="outline" icon="lucide:refresh-cw" :loading="isRefreshing" @click="manualRefresh">
            {{ $t('paymentResult.manualRefresh') }}
          </UButton>
        </div>
      </div>

      <!-- Success state -->
      <div v-else-if="paymentState.status === 'succeeded'"
        class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-8">
        <div class="text-center space-y-6">
          <div
            class="inline-flex items-center justify-center w-20 h-20 bg-success-100 dark:bg-success-900/20 rounded-full">
            <UIcon name="lucide:check-circle" class="h-10 w-10 text-success-600 dark:text-success-400" />
          </div>
          <div>
            <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              {{ $t('paymentResult.paymentSuccess') }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400">
              {{ $t('paymentResult.redirecting') }}
            </p>
          </div>

          <!-- Redirecting indicator -->
          <div class="flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <UIcon name="lucide:loader-circle" class="animate-spin h-4 w-4" />
            <span>{{ $t('paymentResult.redirectingInProgress') }}</span>
          </div>
        </div>
      </div>

      <!-- Failed state -->
      <div v-else-if="paymentState.status === 'failed'"
        class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-8">
        <div class="text-center space-y-6">
          <div class="inline-flex items-center justify-center w-20 h-20 bg-error-100 dark:bg-error-900/20 rounded-full">
            <UIcon name="lucide:x-circle" class="h-10 w-10 text-error-600 dark:text-error-400" />
          </div>
          <div>
            <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              {{ $t('paymentResult.paymentFailed') }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400">
              {{ $t('paymentResult.paymentFailedDesc') }}
            </p>
          </div>

          <!-- Action buttons -->
          <div class="flex justify-center gap-4">
            <UButton variant="outline" icon="lucide:arrow-left" @click="router.back()">
              {{ $t('paymentResult.goBack') }}
            </UButton>
            <UButton icon="lucide:home" @click="router.push('/')">
              {{ $t('paymentResult.goHome') }}
            </UButton>
          </div>
        </div>
      </div>

      <!-- Canceled state -->
      <div v-else-if="paymentState.status === 'canceled'"
        class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-8">
        <div class="text-center space-y-6">
          <div
            class="inline-flex items-center justify-center w-20 h-20 bg-neutral-100 dark:bg-neutral-900/20 rounded-full">
            <UIcon name="lucide:circle-x" class="h-10 w-10 text-neutral-600 dark:text-neutral-400" />
          </div>
          <div>
            <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              {{ $t('paymentResult.paymentCanceled') }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400">
              {{ $t('paymentResult.paymentCanceledDesc') }}
            </p>
          </div>

          <!-- Action buttons -->
          <div class="flex justify-center gap-4">
            <UButton variant="outline" icon="lucide:arrow-left" @click="router.back()">
              {{ $t('paymentResult.goBack') }}
            </UButton>
            <UButton icon="lucide:home" @click="router.push('/')">
              {{ $t('paymentResult.goHome') }}
            </UButton>
          </div>
        </div>
      </div>

      <!-- Error state -->
      <div v-else-if="hasError"
        class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-8">
        <div class="text-center space-y-6">
          <div class="inline-flex items-center justify-center w-20 h-20 bg-error-100 dark:bg-error-900/20 rounded-full">
            <UIcon name="lucide:alert-triangle" class="h-10 w-10 text-error-600 dark:text-error-400" />
          </div>
          <div>
            <h2 class="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
              {{ $t('paymentResult.errorOccurred') }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400">
              {{ errorMessage || $t('paymentResult.errorOccurredDesc') }}
            </p>
          </div>

          <!-- Action buttons -->
          <div class="flex justify-center gap-4">
            <UButton variant="outline" icon="lucide:refresh-cw" @click="manualRefresh">
              {{ $t('paymentResult.retry') }}
            </UButton>
            <UButton icon="lucide:home" @click="router.push('/')">
              {{ $t('paymentResult.goHome') }}
            </UButton>
          </div>
        </div>
      </div>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { PaymentStatusResponse } from '@@/shared/types/billing'


const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()

// State
const isChecking = ref(true)
const isPolling = ref(false)
const isRefreshing = ref(false)
const hasError = ref(false)
const errorMessage = ref<string | null>(null)
const paymentState = ref<PaymentStatusResponse>({
  status: 'pending',
  paid: false,
  productType: ''
})

// Query parameters
const orderId = ref<string | null>(null)
const provider = ref<string | null>(null)

// Polling configuration
const POLLING_INTERVAL = 5000 // 3 seconds
const MAX_POLLING_DURATION = 120000 // 2 minutes
let pollingTimer: ReturnType<typeof setInterval> | null = null
let pollingStartTime: number | null = null

/**
 * Check payment status from API
 */
const checkPaymentStatus = async (): Promise<PaymentStatusResponse | null> => {
  if (!orderId.value) {
    hasError.value = true
    errorMessage.value = 'Order ID is missing'
    return null
  }

  try {
    const status = await $api.get<PaymentStatusResponse>(
      `/api/payment/status?orderNo=${orderId.value}`
    )
    return status
  } catch (err: any) {
    console.error('Failed to check payment status:', err)
    hasError.value = true
    errorMessage.value = err.message || 'Failed to check payment status'
    return null
  }
}

/**
 * Start polling for payment status
 */
const startPolling = () => {
  pollingStartTime = Date.now()
  isPolling.value = true

  pollingTimer = setInterval(async () => {
    // Check if max polling duration exceeded
    if (pollingStartTime && Date.now() - pollingStartTime > MAX_POLLING_DURATION) {
      stopPolling()

      return
    }

    const status = await checkPaymentStatus()
    if (status) {
      paymentState.value = status

      // Stop polling if payment is no longer pending
      if (status.status !== 'pending') {
        stopPolling()
        handlePaymentResult(status)
      }
    }
  }, POLLING_INTERVAL)
}

/**
 * Stop polling
 */
const stopPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  isPolling.value = false
}

/**
 * Handle payment complete (success, failed, or canceled)
 */
const handlePaymentResult = (status: PaymentStatusResponse) => {
  if (status.paid) {
    // Redirect to target URL after a short delay
    setTimeout(() => {
      if (status.productType == 'subscription') {
        router.push('/profile/subscription')
      } else if (status.productType == 'credit_package') {
        router.push('/profile')
      }
    }, 1000)
  }
}

/**
 * Manual refresh button handler
 */
const manualRefresh = async () => {
  isRefreshing.value = true
  hasError.value = false
  errorMessage.value = null

  const status = await checkPaymentStatus()
  if (status) {
    paymentState.value = status

    handlePaymentResult(status)
  }

  isRefreshing.value = false
}

// Initialize
onMounted(async () => {
  // Get order ID and provider from query parameters
  orderId.value = route.query.orderNo as string || null
  provider.value = route.query.provider as string || null

  if (!orderId.value) {
    hasError.value = true
    errorMessage.value = 'Missing required parameter: order_id'
    isChecking.value = false
    return
  }

  // Initial status check
  const status = await checkPaymentStatus()
  /*     const status: PaymentStatusResponse = {
        status: 'succeeded',
        paid: true,
        productType: 'subscription'
      } */
  isChecking.value = false

  if (status) {
    paymentState.value = status

    if (status.status === 'pending') {
      // Start polling for pending payments
      startPolling()
    } else {
      // Handle completed payments
      handlePaymentResult(status)
    }
  }
})

onUnmounted(() => {
  stopPolling()
})

// Page meta
definePageMeta({
  layout: 'default',
  middleware: ['auth']
})

useHead({
  title: 'Payment Result - Fast SaaS'
})
</script>
