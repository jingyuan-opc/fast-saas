<script setup lang="ts">
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { useRouter } from 'vue-router'
import { ref, reactive, computed } from 'vue'
import { useNuxtApp, useToast } from '#imports'
import { emailSchema, passwordSchema } from '@@/shared/utils/validation'
import PasswordStrengthIndicator from '@/components/auth/PasswordStrengthIndicator.vue'
import { useSimpleCountdown } from '@/composables/useSimpleCountdown'
import { z } from 'zod'

const router = useRouter()
const { $api } = useNuxtApp()
const toast = useToast()

// Countdown composable for verification code resend
const { countdown, startCountdown, isCountingDown } = useSimpleCountdown(60)

// Form state
const form = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

// UI state
const step = ref(1) // 1: email, 2: code, 3: password, 4: success
const isLoading = ref(false)
const emailSent = ref(false)

// Dynamic schema based on step
const schema = computed(() => {
  if (step.value === 1) {
    return z.object({
      email: emailSchema
    })
  }

  if (step.value === 2) {
    return z.object({
      email: emailSchema,
      code: z.string().min(6, 'Verification code must be 6 characters long')
    })
  }

  if (step.value === 3) {
    return z.object({
      email: emailSchema,
      code: z.string().min(6, 'Verification code must be 6 characters long'),
      newPassword: passwordSchema,
      confirmPassword: passwordSchema
    }).refine(data => data.newPassword === data.confirmPassword, {
      message: $t('auth.passwordsDoNotMatch'),
      path: ['confirmPassword']
    })
  }

  return z.object({})
})

// Dynamic fields based on step
const fields = computed<AuthFormField[]>(() => {
  const baseFields: AuthFormField[] = [
    {
      name: 'email',
      type: 'email',
      label: $t('auth.email'),
      placeholder: $t('auth.enterEmail'),
      required: true,
      icon: 'i-lucide-mail',
      disabled: step.value > 1
    }
  ]

  if (step.value === 2) {
    baseFields.push({
      name: 'code',
      type: 'text',
      label: $t('auth.verificationCode'),
      placeholder: $t('auth.enterVerificationCode'),
      required: true,
      icon: 'i-lucide-key'
    })
  }

  if (step.value === 3) {
    baseFields.push(
      {
        name: 'code',
        type: 'text',
        label: 'Verification Code',
        placeholder: 'Enter the verification code',
        required: true,
        icon: 'i-lucide-key',
        disabled: true
      },
      {
        name: 'newPassword',
        type: 'password',
        label: $t('auth.newPassword'),
        placeholder: $t('auth.enterNewPasswordPlaceholder'),
        required: true,
        icon: 'i-lucide-lock'
      },
      {
        name: 'confirmPassword',
        type: 'password',
        label: $t('auth.confirmPassword'),
        placeholder: $t('auth.confirmNewPasswordPlaceholder'),
        required: true,
        icon: 'i-lucide-lock'
      }
    )
  }

  return baseFields
})

// Dynamic title and description
const title = computed(() => {
  switch (step.value) {
    case 1:
      return $t('auth.forgotPassword')
    case 2:
      return $t('auth.forgotPassword')
    case 3:
      return $t('auth.resetPassword')
    default:
      return $t('auth.forgotPassword')
  }
})

const description = computed(() => {
  switch (step.value) {
    case 1:
      return $t('auth.helpResetPassword')
    case 2:
      return $t('auth.sentCodeToEmail')
    case 3:
      return $t('auth.enterNewPassword')
    default:
      return ''
  }
})

// Submit button label
const submitLabel = computed(() => {
  switch (step.value) {
    case 1:
      return $t('auth.sendVerificationCode')
    case 2:
      return $t('auth.verifyCode')
    case 3:
      return $t('auth.resetPassword')
    default:
      return 'Submit'
  }
})

// Handle form submission
async function onSubmit(payload: FormSubmitEvent<any>) {
  console.log('handleSubmit payload:', payload, 'step:', step.value)
  if (isLoading.value) return

  // Update form data with payload
  Object.assign(form, payload.data)

  try {
    if (step.value === 1) {
      await sendVerificationCode(payload.data.email)
    } else if (step.value === 2) {
      await verifyCode(payload.data.code)
    } else if (step.value === 3) {
      await resetPassword(payload.data.newPassword)
    }
  } catch (error: any) {
    console.error('Form submission error:', error)
  }
}

// Send verification code
async function sendVerificationCode(email: string) {
  try {
    isLoading.value = true
    console.log('Sending verification code for email:', email)

    await $api.post('/api/auth/send-code', {
      email,
      type: 'password_reset'
    })

    console.log('Verification code sent successfully')
    emailSent.value = true
    step.value = 2
    startCountdown()
    toast.add({
      title: $t('auth.verificationEmailSent'),
      description: $t('auth.enterVerificationCode'),
      color: 'info'
    })
  } catch (error: any) {
    console.error('Failed to send verification code:', error)
    toast.add({
      title: 'Failed to Send Code',
      description: error.message || 'Please try again later',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Resend verification code
async function resendCode() {
  if (form.email) {
    await sendVerificationCode(form.email)
  }
}

// Verify code
async function verifyCode(code: string) {
  try {
    isLoading.value = true
    await $api.post('/api/auth/verify-code', {
      email: form.email,
      code,
      type: 'password_reset'
    })
    step.value = 3
  } catch (error: any) {
    toast.add({
      title: $t('auth.invalidCode'),
      description: error.message || $t('auth.verificationCodeInvalidOrExpired'),
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Reset password
async function resetPassword(newPassword: string) {
  try {
    isLoading.value = true
    await $api.post('/api/auth/reset-password', {
      email: form.email,
      code: form.code,
      newPassword
    })
    step.value = 4
    toast.add({
      title: $t('auth.resetPasswordSuccessful'),
      color: 'success'
    })

    // Automatically redirect to login page after 1 second
    setTimeout(() => {
      redirectToLogin()
    }, 1000)
  } catch (error: any) {
    // Handle specific error cases
    if (error.message?.includes('Invalid or expired verification code')) {
      toast.add({
        title: $t('auth.invalidCode'),
        description: error.message,
        color: 'error'
      })
      step.value = 2
    } else {
      toast.add({
        title: 'Reset Failed',
        description: error.message || 'Please try again later',
        color: 'error'
      })
    }
  } finally {
    isLoading.value = false
  }
}

// Go back to previous step
function goBack() {
  if (step.value > 1) {
    step.value--
    if (step.value === 1) {
      // Reset verification code if going back to email step
      form.code = ''
      emailSent.value = false
    }
  }
}

// Redirect to login page
function redirectToLogin() {
  router.push('/auth/login')
}
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-4 p-4 my-20">
    <UPageCard class="w-full max-w-md">
      <!-- Steps 1-3: Form -->
      <UAuthForm v-if="step <= 3" :title="title" :description="description" icon="i-lucide-key" :schema="schema"
        :fields="fields" :loading="isLoading" :submit="{ label: submitLabel, block: true }" @submit="onSubmit">
        <!-- Custom content for step 2 -->
        <template #validation>
          <!-- Email display for step 2 -->
          <div v-if="step === 2" class="text-center mb-4">
            <p class="text-gray-600">{{ $t('auth.verificationEmailSent') }}</p>

          </div>

          <!-- Password Strength Indicator (only show in step 3 when password is filled) -->
          <PasswordStrengthIndicator v-if="step === 3 && form.newPassword" :password="form.newPassword" class="mb-4" />

          <!-- Resend Code Button (only show in step 2) -->
          <div v-if="step === 2" class="text-right mb-4">
            <UButton size="sm" variant="link" :disabled="isCountingDown || isLoading" @click="resendCode">
              {{ isCountingDown ? $t('auth.resendIn', { countdown }) : $t('auth.resendVerificationEmail') }}
            </UButton>
          </div>
        </template>
      </UAuthForm>

      <!-- Step 4: Success -->
      <div v-else-if="step === 4" class="text-center space-y-4 p-8">
        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <UIcon name="i-lucide-check-circle" class="w-10 h-10 text-green-500" />
        </div>
        <h2 class="text-2xl font-bold text-gray-900">Password Reset Successful!</h2>
        <p class="text-gray-600">Your password has been reset. You can now sign in with your new password.</p>
        <UButton class="w-full" @click="redirectToLogin">
          {{ $t('auth.goToLogin') }}
        </UButton>
      </div>

      <!-- Back Button -->
      <div v-if="step > 1 && step <= 3" class="text-center mt-4">
        <UButton variant="link" size="sm" @click="goBack">
          <UIcon name="i-lucide-chevron-left" class="h-4 w-4 mr-1" />
          {{ $t('auth.backToPreviousStep') }}
        </UButton>
      </div>
    </UPageCard>
  </div>
</template>