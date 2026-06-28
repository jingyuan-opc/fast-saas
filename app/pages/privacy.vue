<template>
  <div class="flex-1 min-h-screen bg-gray-50 dark:bg-gray-950">
    <UContainer class="space-y-12 py-12 md:py-20">
      <header class="text-center space-y-4">
        <h1 class="text-4xl font-light tracking-tight text-gray-900 dark:text-white">
          {{ $t('legalPages.privacy.title') }}
        </h1>
        <p class="text-lg text-gray-600 dark:text-gray-400 max-w-3xl mx-auto font-light">
          {{ $t('legalPages.privacy.intro') }}
        </p>
      </header>

      <div class="glass-card p-6">
        <UAccordion :items="privacySections" icon="i-lucide-chevron-down" size="lg" />
      </div>

    </UContainer>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  pageTransition: {
    name: 'page',
    mode: 'out-in'
  }
})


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
const { t } = useI18n()

const privacySections = computed(() => [
  {
    label: t('legalPages.privacy.dataWeCollect'),
    content: t('legalPages.privacy.dataWeCollectBody')
  },
  {
    label: t('legalPages.privacy.howWeUse'),
    content: t('legalPages.privacy.howWeUseBody')
  },
  {
    label: t('legalPages.privacy.sharing'),
    content: t('legalPages.privacy.sharingBody')
  },
  {
    label: t('legalPages.privacy.security'),
    content: t('legalPages.privacy.securityBody')
  },
  {
    label: t('legalPages.privacy.rights'),
    content: t('legalPages.privacy.rightsBody')
  }
])
</script>
