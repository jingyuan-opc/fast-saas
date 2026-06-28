<script setup lang="ts">
import { computed } from 'vue'
import { validatePasswordComplexity } from '@@/shared/utils/validation'

interface Props {
  password: string
}

const props = defineProps<Props>()

// 密码强度计算属性
const passwordValidation = computed(() => {
  return validatePasswordComplexity(props.password)
})

const hasMinLength = computed(() => {
  return props.password.length >= 8 && props.password.length <= 30
})

const hasTwoTypes = computed(() => {
  return passwordValidation.value.isValid
})

const passwordStrengthPercentage = computed(() => {
  let percentage = 0
  if (hasMinLength.value) percentage += 50
  if (hasTwoTypes.value) percentage += 50
  return percentage
})

const passwordStrengthColor = computed(() => {
  const percentage = passwordStrengthPercentage.value
  if (percentage === 0) return 'bg-gray-300'
  if (percentage === 50) return 'bg-yellow-500'
  if (percentage === 100) return 'bg-green-500'
  return 'bg-gray-300'
})

const passwordStrengthText = computed(() => {
  const percentage = passwordStrengthPercentage.value
  if (percentage === 0) return '很弱'
  if (percentage === 50) return '一般'
  if (percentage === 100) return '强'
  return '很弱'
})
</script>

<template>
  <div v-if="password" class="mt-2">
    <div class="flex items-center gap-2 mb-1">
      <div class="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div 
          class="h-full transition-all duration-300"
          :class="passwordStrengthColor"
          :style="{ width: `${passwordStrengthPercentage}%` }"
        />
      </div>
      <span class="text-xs">{{ passwordStrengthText }}</span>
    </div>
    <div class="text-xs text-gray-500 dark:text-gray-400">
      <div class="flex items-center gap-1" :class="{ 'text-green-500': hasMinLength }">
        <UIcon :name="hasMinLength ? 'i-lucide-check-circle' : 'i-lucide-circle'" class="h-3 w-3" />
        <span>长度8-30位</span>
      </div>
      <div class="flex items-center gap-1" :class="{ 'text-green-500': hasTwoTypes }">
        <UIcon :name="hasTwoTypes ? 'i-lucide-check-circle' : 'i-lucide-circle'" class="h-3 w-3" />
        <span>包含两种字符类型</span>
      </div>
    </div>
  </div>
</template>