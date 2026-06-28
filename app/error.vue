<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
    <div class="text-center">
      <h1 class="text-4xl font-bold text-gray-900 dark:text-white mb-4">
        {{ error.statusCode }}
      </h1>
      <p class="text-xl text-gray-600 dark:text-gray-300 mb-8">
        {{ error.statusMessage }}
      </p>
      <button
        class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        @click="handleError"
      >
        Go back home
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps({
  error: {
    type: Object as () => {
      statusCode: number
      statusMessage: string
    },
    required: true
  }
})

const handleError = () => {
  clearError({ redirect: '/' })
}
</script>
