<script setup lang="ts">
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import type { ZodType } from 'zod'

interface Props {
  title: string
  description?: string
  icon?: string
  schema: ZodType
  fields: AuthFormField[]
  loading?: boolean
  providers?: Array<{ label: string; icon: string; onClick: () => void }>
}

const props = withDefaults(defineProps<Props>(), {
  description: '',
  icon: 'i-lucide-lock',
  loading: false,
  providers: () => []
})

const emit = defineEmits<{
  (e: 'submit', payload: FormSubmitEvent<any>): void
}>()
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-50 via-white to-gray-50 dark:from-primary-950 dark:via-gray-900 dark:to-gray-950">
    <!-- Background decoration -->
    <div class="absolute inset-0 overflow-hidden">
      <div class="absolute -top-40 -right-40 w-80 h-80 bg-primary-200/20 rounded-full blur-3xl"></div>
      <div class="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl"></div>
    </div>

    <div class="relative w-full max-w-md">


      <!-- Form Card -->
      <div class="card-glass shadow-professional-lg">
        <UAuthForm
          :schema="schema"
          :fields="fields"
          :title="title"
          :icon="icon"
          :loading="loading"
          :providers="providers"
          @submit="emit('submit', $event)"
          class="p-8"
        >
          <template #description>
            <slot name="description">
              <p class="text-body text-center">{{ description }}</p>
            </slot>
          </template>

          <slot />

          <template #password-hint>
            <div class="text-right mt-2">
              <slot name="password-hint" />
            </div>
          </template>

          <template #footer>
            <div class="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <slot name="footer">
                <p class="text-caption text-center">
                  {{ $t('auth.agreeTermsText') }}
                  <ULink to="/terms" class="link-underline font-medium"> {{ $t('footer.terms') }}</ULink>
                  {{ $t('auth.and') }}
                  <ULink to="/privacy" class="link-underline font-medium">{{ $t('footer.privacy') }}</ULink>
                </p>
              </slot>
            </div>
          </template>
        </UAuthForm>
      </div>

    </div>
  </div>
</template>