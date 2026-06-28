/**
 * Simple Countdown Timer Composable
 * Fixed version with proper reactivity
 */

import { ref, computed, readonly, onUnmounted } from 'vue'

export function useSimpleCountdown(initialSeconds = 60) {
  const countdown = ref(0)
  const isCountingDown = ref(false)
  let timer: ReturnType<typeof setInterval> | null = null

  const startCountdown = (seconds = initialSeconds) => {
    console.log('🚀 Starting simple countdown with seconds:', seconds)
    countdown.value = seconds
    isCountingDown.value = true
    console.log('⏰ Set countdown to:', countdown.value, 'isCountingDown:', isCountingDown.value)

    // Clear any existing timer
    if (timer) {
      console.log('🧹 Clearing existing timer')
      clearInterval(timer)
    }

    timer = setInterval(() => {
      countdown.value--
      console.log('⏱️ Simple countdown tick:', countdown.value, 'isCountingDown:', isCountingDown.value)

      if (countdown.value <= 0) {
        if (timer) {
          console.log('✅ Simple countdown finished')
          clearInterval(timer)
          timer = null
          isCountingDown.value = false
        }
      }
    }, 1000)
    console.log('🔔 Simple timer started')
  }

  const stopCountdown = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    countdown.value = 0
    isCountingDown.value = false
  }

  // Auto cleanup on component unmount
  onUnmounted(() => {
    stopCountdown()
  })

  return {
    countdown: readonly(countdown),
    startCountdown,
    stopCountdown,
    isCountingDown: readonly(isCountingDown),
    debug: () => {
      console.log('🔧 Simple Debug: countdown =', countdown.value, 'isCountingDown =', isCountingDown.value)
    }
  }
}