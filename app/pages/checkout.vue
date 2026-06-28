<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 py-6 sm:py-12">
    <UContainer class="max-w-3xl mx-auto px-4 sm:px-6">
      <!-- Back button -->
      <div class="mb-4 sm:mb-6">
        <UButton icon="lucide:arrow-left" variant="ghost" color="neutral" size="sm" @click="router.back()">
          {{ $t('checkout.back') }}
        </UButton>
      </div>

      <!-- Loading state -->
      <div v-if="isLoading" class="flex justify-center items-center py-16 sm:py-24">
        <div class="text-center">
          <UIcon name="lucide:loader-circle"
            class="animate-spin h-10 w-10 sm:h-12 sm:w-12 text-primary-500 mx-auto mb-3 sm:mb-4" />
          <p class="text-sm sm:text-base text-gray-600 dark:text-gray-400">{{ $t('checkout.loading') }}</p>
        </div>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="text-center py-16 sm:py-24">
        <div
          class="inline-flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-error-100 dark:bg-error-900/20 rounded-full mb-3 sm:mb-4">
          <UIcon name="lucide:alert-circle" class="h-7 w-7 sm:h-8 sm:w-8 text-error-600 dark:text-error-400" />
        </div>
        <h2 class="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2">
          {{ $t('checkout.error') }}
        </h2>
        <p class="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4 sm:mb-6">{{ error }}</p>
        <UButton variant="outline" size="sm" @click="router.back()">
          {{ $t('checkout.back') }}
        </UButton>
      </div>

      <!-- QR Code display for WeChat PC -->
      <div v-else-if="showQRCode" class="space-y-4 sm:space-y-6">
        <div
          class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4 sm:p-8">
          <div class="text-center space-y-4 sm:space-y-6">
            <div
              class="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-primary-100 dark:bg-primary-900/20 rounded-full">
              <UIcon name="lucide:qr-code" class="h-6 w-6 sm:h-8 sm:w-8 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h2 class="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                {{ $t('checkout.scanToPay') }}
              </h2>
              <p class="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                {{ $t('checkout.wechatPayInstructions') }}
              </p>
            </div>

            <!-- QR Code -->
            <div class="flex justify-center">
              <div class="bg-white p-3 sm:p-4 rounded-xl shadow-inner border border-gray-200">
                <canvas ref="qrCanvas" class="w-48 h-48 sm:w-64 sm:h-64"></canvas>
              </div>
            </div>

            <!-- Product info -->
            <div v-if="productInfo" class="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 sm:p-4 text-left">
              <div class="flex justify-between items-center">
                <span class="text-sm sm:text-base text-gray-600 dark:text-gray-400">{{ productInfo.name }}</span>
                <span class="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">
                  {{ productInfo.currency === 'USD' ? '$' : '¥' }}{{ productInfo.price }}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>

      <!-- Checkout form -->
      <div v-else class="space-y-6">
        <!-- Product info card -->
        <div
          class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4 sm:p-6">
          <h2 class="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">
            {{ $t('checkout.orderSummary') }}
          </h2>
          <div v-if="productInfo" class="space-y-2 sm:space-y-3">
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ $t('checkout.product') }}</span>
              <span class="font-medium text-sm sm:text-base text-gray-900 dark:text-white">{{ productInfo.name }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ $t('checkout.price') }}</span>
              <span class="font-medium text-sm sm:text-base text-gray-900 dark:text-white">
                {{ productInfo.currency === 'USD' ? '$' : '¥' }}{{ productInfo.price }}
              </span>
            </div>
            <div v-if="productInfo.credits" class="flex justify-between items-center">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ $t('pricingPage.creditPackages.neverExpired')
                }}</span>
              <span class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 text-right">
                {{ $t('pricingPage.creditPackages.withCredits', { credits: productInfo.credits }) }}
              </span>
            </div>
            <div v-if="productInfo.interval" class="flex justify-between items-center">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ $t('subscription.interval') }}</span>
              <span class="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                {{ productInfo.interval === 'monthly' || productInfo.interval === 'month' ?
                  $t('subscription.interval.monthly') : $t('subscription.interval.yearly') }}
              </span>
            </div>
            <div v-if="productInfo.description"
              class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ $t('checkout.description') }}</span>
              <span class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 text-right max-w-full sm:max-w-xs">{{
                productInfo.description }}</span>
            </div>
          </div>
        </div>

        <!-- Payment method selection -->
        <div
          class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-4 sm:p-6">
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {{ $t('checkout.selectPayment') }}
          </h2>

          <div v-if="paymentProviders.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div v-for="provider in paymentProviders" :key="provider.code" :class="[
              'flex flex-col items-center justify-center p-4 sm:p-6 rounded-xl border-2 cursor-pointer transition-all',
              selectedProvider === provider.code
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
            ]" @click="selectedProvider = provider.code">
              <!-- Icon -->
              <div :class="[
                'w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center mb-2 sm:mb-3 transition-colors',
                selectedProvider === provider.code
                  ? 'bg-primary-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
              ]">
                <UIcon :name="getProviderIcon(provider.code)" class="h-5 w-5 sm:h-6 sm:w-6" />
              </div>

              <!-- Name -->
              <p class="font-medium text-sm sm:text-base text-gray-900 dark:text-white text-center">
                {{ provider.name }}
              </p>

              <!-- Selected indicator -->
              <div v-if="selectedProvider === provider.code" class="mt-1 sm:mt-2">
                <UIcon name="lucide:check-circle" class="h-4 w-4 sm:h-5 sm:w-5 text-primary-500" />
              </div>
            </div>
          </div>

          <div v-else class="text-center py-6 sm:py-8 text-gray-500 dark:text-gray-400 text-sm">
            {{ $t('checkout.noPaymentMethods') }}
          </div>
        </div>

        <!-- Submit button -->
        <UButton block size="lg" :loading="isSubmitting" :disabled="!selectedProvider || isSubmitting"
          @click="handleSubmit">
          {{ $t('checkout.confirmPayment') }}
        </UButton>
      </div>
    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import type { CheckoutResponse } from '@@/shared/types/billing'
import type { PaymentStatusResponse } from '@@/shared/types/billing'

import { getProviderIcon, getProviderName } from '@@/shared/constants/payment'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()

// State
const isLoading = ref(true)
const isSubmitting = ref(false)
const error = ref<string | null>(null)
const showQRCode = ref(false)
// Store raw provider data (codes only)
const rawPaymentProviders = ref<Array<{ code: string; productId: string }>>([])
const selectedProvider = ref<string | null>(null)
const checkoutResult = ref<CheckoutResponse | null>(null)
const qrCanvas = ref<HTMLCanvasElement | null>(null)
const productInfo = ref<{
  id: number
  name: string
  description: string | null
  price: string
  currency: string
  credits?: number
  interval?: string
  enableProviders?: Array<{ code: string; productId: string }>
} | null>(null)

// Product type and id from route params
const productType = ref<'subscription' | 'credit' | null>(null)
const productId = ref<number | null>(null)

// Detect if mobile device
const isMobile = ref(false)
const checkMobile = () => {
  isMobile.value = isMobileOrTablet(window.navigator.userAgent)
}

// Polling interval for payment status
let pollingInterval: ReturnType<typeof setInterval> | null = null

// Computed: Payment providers with reactive names based on current locale
const paymentProviders = computed(() => {
  return rawPaymentProviders.value.map(ep => ({
    code: ep.code,
    name: getProviderName(ep.code, locale.value as 'en' | 'zh')
  }))
})

// Fetch product info
const fetchProductInfo = async () => {
  if (!productId.value || !productType.value) {
    error.value = 'Invalid product'
    return
  }

  try {
    if (productType.value === 'subscription') {
      const data = await $api.get<{
        id: number
        name: string
        description: string | null
        price: string
        currency: string
        interval: string
        creditsIncluded: number
        enableProviders: Array<{ code: string; productId: string }>
      }>(`/api/subscription/plans/${productId.value}`)
      productInfo.value = data
      // Store raw provider data
      rawPaymentProviders.value = data.enableProviders || []
    } else if (productType.value === 'credit') {
      const data = await $api.get<{
        id: number
        name: string
        description: string | null
        price: string
        currency: string
        credits: number
        enableProviders: Array<{ code: string; productId: string }>
      }>(`/api/credits/packages/${productId.value}`)
      productInfo.value = data
      // Store raw provider data
      rawPaymentProviders.value = data.enableProviders || []
    }
  } catch (err) {
    console.error('Failed to fetch product info:', err)
    error.value = 'Failed to load product information'
  }
}

// Select first provider by default after fetching product info
const selectDefaultProvider = () => {
  if (rawPaymentProviders.value.length > 0) {
    selectedProvider.value = rawPaymentProviders.value[0].code
  }
}

// Handle submit
const handleSubmit = async () => {
  if (!selectedProvider.value || isSubmitting.value || !productId.value || !productType.value) return

  isSubmitting.value = true
  error.value = null

  try {
    const isH5 = isMobile.value ? 'h5' : 'pc'
    let result: CheckoutResponse

    //result = { provider: 'wechatpay', plat: 'pc', checkoutUrl: 'https://www.baidu.com', sessionId: '123456', orderNo: '123456' }

    if (productType.value === 'subscription') {
      result = await $api.post<CheckoutResponse>('/api/subscription/join', {
        planId: productId.value,
        provider: selectedProvider.value,
        plat: isH5
      })
    } else if (productType.value === 'credit') {
      result = await $api.post<CheckoutResponse>('/api/credits/buy', {
        packageId: productId.value,
        provider: selectedProvider.value,
        plat: isH5
      })
    } else {
      throw new Error('Invalid product type')
    } 

    checkoutResult.value = result

    // Check if WeChat Pay or Alipay on PC (show QR code)
    if (result.plat === 'pc' && (result.provider === 'wechatpay' || result.provider === 'alipay')) {
      showQRCode.value = true
      await nextTick()
      await generateQRCode(result.checkoutUrl)
      startPolling()
    } else {
      // Mobile H5: Redirect to checkout URL (will trigger App automatically)
      await navigateTo(result.checkoutUrl, { external: true })
    }
  } catch (err: any) {
    error.value = err.message || t('checkout.failedToCreateCheckout')
  } finally {
    isSubmitting.value = false
  }
}

// Generate QR code
const generateQRCode = async (url: string) => {
  if (!qrCanvas.value) return

  try {
    await QRCode.toCanvas(qrCanvas.value, url, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
  } catch (err) {
    console.error('Failed to generate QR code:', err)
  }
}

const checkPaymentStatus = async (): Promise<PaymentStatusResponse | null> => {
  const orderNo = checkoutResult.value?.orderNo
  if (!orderNo) {

    return null
  }


  try {
    const status = await $api.get<PaymentStatusResponse>(
      `/api/payment/status?orderNo=${orderNo}`
    )
    return status
  } catch (err: any) {
    return { status: 'failed', paid: false, productType: productType.value || '' }
  }
}


// Start polling for payment status
const startPolling = () => {
  // Poll every 3 seconds
  pollingInterval = setInterval(async () => {
    // TODO: Implement payment status check
    // For now, just log
    const status = await checkPaymentStatus()
    if (status?.status !== 'pending') {
      stopPolling()
      // Redirect to success page
      await navigateTo(`/payment-result?orderNo=${checkoutResult.value?.orderNo}`)
    }
  }, 8000)
}

// Stop polling
const stopPolling = () => {
  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }
}

// Initialize
onMounted(async () => {
  // Get type and id from route params
  productType.value = (route.query.type as 'subscription' | 'credit') || null
  productId.value = Number(route.query.id) || null

  if (!productId.value || !productType.value) {
    error.value = 'Invalid product parameters'
    isLoading.value = false
    return
  }

  checkMobile()
  await fetchProductInfo()
  selectDefaultProvider()
  isLoading.value = false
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
  title: 'Checkout - Fast SaaS'
})
</script>
