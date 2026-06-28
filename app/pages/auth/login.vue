<script setup lang="ts">
import type { FormSubmitEvent, AuthFormField } from '@nuxt/ui'
import { loginSchema } from '@@/shared/utils/validation'

const toast = useToast()
const { login, loginWithGoogle, loginWithGitHub } = useAuthStore()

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

const fields = computed<AuthFormField[]>(() => [{
  name: 'email',
  type: 'email',
  label: $t('auth.email'),
  placeholder: $t('auth.enterEmail'),

  required: true
}, {
  name: 'password',
  label: $t('auth.password'),
  type: 'password',
  placeholder: $t('auth.enterPassword'),

  required: true
}])

const oauthLoading = ref<string | null>('')

const providers = computed(() => [{
  label: 'Google',
  icon: 'mdi:google',

  onClick: async () => {
    try {
      oauthLoading.value = 'google'
      await loginWithGoogle()
    } catch (error: any) {
      console.error('Google login error:', error)
      toast.add({
        title: $t('auth.login.errors.googleLoginFailed'),
        description: error?.data?.message || error?.message || $t('auth.login.errors.tryAgain'),
        color: 'error'
      })
    } finally {
      oauthLoading.value = null
    }
  }
}, {
  label: 'GitHub',
  icon: 'mdi:github',
  onClick: async () => {
    try {
      oauthLoading.value = 'github'
      await loginWithGitHub()
    } catch (error: any) {
      console.error('GitHub login error:', error)
      toast.add({
        title: $t('auth.login.errors.githubLoginFailed'),
        description: error?.data?.message || error?.message || $t('auth.login.errors.tryAgain'),
        color: 'error'
      })
    } finally {
      oauthLoading.value = null
    }
  }
}])

const loading = ref(false)

async function onSubmit(payload: FormSubmitEvent<any>) {
  if (loading.value) return
  loading.value = true
  try {
    await login(
      payload.data.email,
      payload.data.password,
      { remember: true }
    )

    //toast.add({ title: 'Welcome back', color: 'success' })
    // login method now handles redirects, no need to navigate here
  } catch (e: any) {
    console.error('Login error:', e)
    toast.add({
      title: 'Login failed',
      description: e?.data?.message || e?.message || 'Please try again',
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthFormLayout
    :title="$t('auth.welcomeBack')"
    :schema="loginSchema"
    :fields="fields"
    :providers="providers"
    :loading="loading"
    @submit="onSubmit"
  >
    <template #description>
      {{ $t('auth.dontHaveAccount') }} <ULink to="/auth/register" class="text-primary font-medium">{{ $t('auth.signUp') }}</ULink>.
    </template>
    <template #password-hint>
      <ULink to="/auth/forgot-password" class="text-primary font-medium" tabindex="-1">{{ $t('auth.forgotPassword') }}</ULink>
    </template>
  </AuthFormLayout>
</template>
