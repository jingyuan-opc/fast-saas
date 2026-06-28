<template>
  <div class="about-page min-h-screen bg-gray-50 dark:bg-gray-950">
    <UContainer class="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl space-y-12 py-12 md:py-20">
      <header class="text-center space-y-4">
        <h1 class="text-4xl font-light tracking-tight text-gray-900 dark:text-white">{{ $t('about.title') }}</h1>
        <p class="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto font-light">{{ $t('about.subtitle') }}</p>
      </header>

      <div class="space-y-8">
        <div class="glass-card p-8 hover:shadow-lg transition-all duration-300">
          <h2 class="text-2xl font-medium text-gray-900 dark:text-white mb-4">{{ $t('about.aiWrapper.title') }}</h2>
          <p class="text-gray-600 dark:text-gray-400 leading-relaxed font-light">{{ $t('about.aiWrapper.content') }}</p>
        </div>

        <div class="glass-card p-8 hover:shadow-lg transition-all duration-300">
          <h2 class="text-2xl font-medium text-gray-900 dark:text-white mb-4">{{ $t('about.product.title') }}</h2>
          <p class="text-gray-600 dark:text-gray-400 leading-relaxed font-light">{{ $t('about.product.content') }}</p>
        </div>

        <div class="glass-card p-8 hover:shadow-lg transition-all duration-300">
          <h2 class="text-2xl font-medium text-gray-900 dark:text-white mb-4">{{ $t('about.support.title') }}</h2>
          <p class="text-gray-600 dark:text-gray-400 leading-relaxed font-light" v-html="$t('about.support.content', { email })"></p>
        </div>

        <div class="glass-card p-8 hover:shadow-lg transition-all duration-300">
          <h2 class="text-2xl font-medium text-gray-900 dark:text-white mb-4">{{ $t('about.policy.title') }}</h2>
          <p class="text-gray-600 dark:text-gray-400 leading-relaxed font-light">{{ $t('about.policy.content') }}</p>
        </div>
      </div>
    </UContainer>
  </div>
</template>

<script setup lang="ts">

const email = 'support@ai-photos.art'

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
</script>
