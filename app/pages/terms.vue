<template>
  <div class="flex-1 min-h-screen bg-gray-50 dark:bg-gray-950">
    <UContainer class="space-y-12 py-12 md:py-20">
      <header class="text-center space-y-4">
        <h1 class="text-4xl font-light tracking-tight text-gray-900 dark:text-white">
          {{ $t('legalPages.terms.title') }}
        </h1>
        <p class="text-lg text-gray-600 dark:text-gray-400 max-w-3xl mx-auto font-light">
          {{ $t('legalPages.terms.intro') }}
        </p>
      </header>

      <UTimeline orientation="vertical" :items="termsSections">
        <template #default="{ item }">
          <div class="glass-card p-6 space-y-3">
            <h2 class="text-2xl font-medium text-gray-900 dark:text-white">
              {{ item.title }}
            </h2>
            <p class="text-gray-600 dark:text-gray-400 leading-relaxed">
              {{ item.description }}
            </p>
          </div>
        </template>
      </UTimeline>

    </UContainer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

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

const termsSections = computed(() => [
  {
    title: t('legalPages.terms.acceptance'),
    description: t('legalPages.terms.acceptanceBody')
  },
  {
    title: t('legalPages.terms.usage'),
    description: t('legalPages.terms.usageBody')
  },
  {
    title: t('legalPages.terms.billing'),
    description: t('legalPages.terms.billingBody')
  },
  {
    title: t('legalPages.terms.aiDisclosure'),
    description: t('legalPages.terms.aiDisclosureBody')
  },
  {
    title: t('legalPages.terms.intellectualProperty'),
    description: t('legalPages.terms.intellectualPropertyBody')
  },
  {
    title: t('legalPages.terms.termination'),
    description: t('legalPages.terms.terminationBody')
  },
  {
    title: t('legalPages.terms.changes'),
    description: t('legalPages.terms.changesBody')
  }
])
</script>
