<script setup lang="ts">
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { z } from 'zod'

import { reactive, ref, computed } from 'vue'
import { useToast, useNuxtApp, navigateTo } from '#imports'
import PasswordStrengthIndicator from '@/components/auth/PasswordStrengthIndicator.vue'

import { emailSchema, passwordSchema } from '@@/shared/utils/validation'
import { useAuthStore } from '@/stores/auth'
import { useSimpleCountdown } from '@/composables/useSimpleCountdown'

const toast = useToast()
const authStore = useAuthStore()

useHead({
  title: "About Fast SaaS - AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架",
  meta: [
    { name: 'description', content: 'AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - Fast SaaS' },
    { name: 'keywords', content: 'AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - Fast SaaS' },
    { property: 'og:title', content: 'AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架-Fast SaaS' },
    { property: 'og:description', content: 'AI Fast-SaaS,Nuxt.js全栈AI saas应用脚手架  - Fast SaaS' },
    { property: 'og:type', content: 'website' },
    { name: 'robots', content: 'index, follow' }
  ]
});

// Countdown composable for verification code resend
const { countdown, startCountdown, isCountingDown } = useSimpleCountdown(60)

// Form state
const form = reactive({
  email: '',
  password: '',
  code: ''
})

// UI state
const step = ref(1) // 1: email, 2: register
const sending = ref(false)
const loading = ref(false)
const emailSent = ref(false)

// Dynamic schema based on step
const schema = computed(() => {
  if (step.value === 1) {
    return z.object({
      email: emailSchema
    })
  }

  return z.object({
    email: emailSchema,
    password: passwordSchema,
    code: z.string().min(6, 'Verification code must be 6 characters long')
  })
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
      disabled: step.value === 2 && emailSent.value
    }
  ]

  if (step.value === 2) {
    baseFields.push(
      {
        name: 'password',
        type: 'password',
        label: $t('auth.password'),
        placeholder: $t('auth.enterPassword'),
        required: true
      },
      {
        name: 'code',
        type: 'text',
        label: $t('auth.verificationCode'),
        placeholder: $t('auth.enterVerificationCode'),
        required: true
      }
    )
  }

  return baseFields
})

// Submit button label
const submitLabel = computed(() => {
  if (step.value === 1) return $t('auth.sendVerificationCode')
  return $t('auth.createAccountBtn')
})

async function onSubmit(payload: FormSubmitEvent<any>) {
  console.log('🚀 Register Form Submitted:', payload, 'step:', step.value, 'loading:', loading.value)
  if (loading.value) return

  loading.value = true

  try {
    // Update form with payload
    Object.assign(form, payload.data)

    if (step.value === 1) {
      // Step 1: Send verification code
      await sendVerificationCode(payload.data.email)
    } else {
      // Step 2: Complete registration
      await authStore.register({
        email: payload.data.email,
        password: payload.data.password,
        code: payload.data.code
      })
    }
  } catch (e: any) {
    console.error('Registration failed:', e)
    // Error handling is done by authStore and $api plugin
  } finally {
    loading.value = false
  }
}

async function sendVerificationCode(email: string) {
  if (sending.value || isCountingDown.value) return

  sending.value = true
  try {
    console.log('📧 Sending verification code to:', email)
    const { $api } = useNuxtApp()
    const res = await $api.post<{ sent: boolean }>('/api/auth/send-code', { email, type: 'register' })

    if (res?.sent) {
      console.log('✅ Email sent successfully')
      emailSent.value = true
      step.value = 2
      startCountdown(60)
      toast.add({
        title: $t('auth.verificationEmailSent'),
        description: $t('auth.verificationEmailSentTo', { email }),
        color: 'info'
      })
    } else {
      toast.add({ title: 'Send verification failed', description: 'Please try again', color: 'error' })
    }
  } catch (e: any) {
    console.error('💥 Error sending verification code:', e)
    toast.add({ title: 'Failed to send verification', description: e?.data?.message || e?.message || 'Please try again later', color: 'error' })
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-4 p-4 my-20" style="min-height: 400px;">
    <UPageCard class="w-full max-w-md">
      <UAuthForm :title="$t('auth.createAccount')" icon="i-lucide-user-plus" :schema="schema" :fields="fields"
        :loading="loading" :submit="{ label: submitLabel, block: true }" @submit="onSubmit">
        <template #description>
          {{ $t('auth.alreadyHaveAccount') }}
          <ULink to="/auth/login" class="text-primary font-medium">{{ $t('auth.signIn') }}</ULink>.
        </template>

        <!-- Custom content for step 2 -->
        <template #validation>
          <!-- Password Strength Indicator (only show when password is filled) -->
          <!-- <PasswordStrengthIndicator v-if="form.password" :password="form.password" class="mb-4" /> -->

          <!-- Resend verification code section (only show in step 2) -->
          <div v-if="step === 2" class="flex items-center justify-between p-3 bg-gray-50 rounded-md mb-4">
            <span class="text-sm text-gray-600">{{ $t('auth.verificationEmailSent') }}</span>
            <UButton size="xs" variant="soft" :loading="sending" :disabled="isCountingDown"
              @click="sendVerificationCode(form.email)">
              <span v-if="!isCountingDown">{{ $t('auth.sentCodeToEmail') }}</span>
              <span v-else>{{ $t('auth.resendIn', { countdown }) }}</span>
            </UButton>
          </div>
        </template>

        <template #footer>
          {{ $t('auth.bySigningUp') }}
          <ULink to="/terms" class="text-primary font-medium"> {{ $t('footer.terms') }}</ULink>
          {{ $t('auth.and') }}
          <ULink to="/privacy" class="text-primary font-medium">{{ $t('footer.privacy') }}</ULink>.
        </template>
      </UAuthForm>
    </UPageCard>
  </div>
</template>
