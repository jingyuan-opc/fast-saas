<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const authStore = useAuthStore()

onMounted(async () => {
  const token = route.query.token as string
  const provider = route.query.provider as string

  if (!token) {
    // If no token, redirect to login
    await navigateTo('/auth/login')
    return
  }

  // Handle the OAuth callback
  await authStore.handleOAuthCallback(token, provider)
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
    <div class="glass-card p-8 max-w-md w-full mx-4">
      <div class="text-center space-y-4">
        <div class="flex justify-center">
          <UIcon name="lucide:loader-2" class="w-12 h-12 text-primary-500 animate-spin" />
        </div>
        <h2 class="text-2xl font-semibold text-gray-900 dark:text-white">Completing Authentication</h2>
        <p class="text-gray-600 dark:text-gray-400">Please wait while we complete your authentication...</p>
      </div>
    </div>
  </div>
</template>