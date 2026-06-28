
export default defineNuxtConfig({
  compatibilityDate: '2025-11-05',

  // Devtools configuration
  devtools: { enabled: process.env.NODE_ENV != 'production' },

  // Modules configuration
  modules: [
    '@nuxt/ui',
    '@nuxt/icon',
    '@nuxtjs/i18n',
    '@nuxtjs/color-mode',
    '@pinia/nuxt'
  ],

  icon: {
    mode: 'css',
    cssLayer: 'base',
    provider: 'server',
    serverBundle: {
      collections: ['mdi', 'lucide']
    }
  },

  // Color mode configuration
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    classSuffix: ''
  },

  //应用程序的所有页面中
  css: ['~/assets/css/main.css'],

  // I18n configuration
  i18n: {
    locales: [
      { code: 'en', iso: 'en-US', name: 'English', file: 'en.json' },
      { code: 'zh', iso: 'zh-CN', name: '中文', file: 'zh.json' },
    ],
    defaultLocale: 'zh',
    strategy: 'no_prefix',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
      alwaysRedirect: false,
      fallbackLocale: 'zh'
    }
  },

  //https://ui.nuxt.com/docs/getting-started/integrations/fonts
  ui: {
    fonts: false
  },

  app: {
    baseURL: process.env.NUXT_BASE_URL || ''
  },

  // 配置toast全局设置
  appConfig: {
    appName: process.env.APP_NAME || 'Fast-Saas',
    toaster: {
      position: 'bottom-center',
      duration: 1000,
      expand: false,
      max: 2
    }
  },

  //runtimeConfig API 将环境变量等值暴露给应用程序的其余部分
  runtimeConfig: {
    public: {
      appIdentity: process.env.APP_IDENTITY || 'fast-saas',
      cosDomain: process.env.QINIU_COS_DOMAIN,
      apiBaseUrl: process.env.NUXT_BASE_URL || ''
    }
  },

  // Route rules
  routeRules: {
    '/': { prerender: true },
    '/about': { prerender: true },
    '/pricing': { prerender: true },
    '/privacy': { prerender: true },
    '/terms': { prerender: true },
    '/ai-sessions': { prerender: true },

  },
  
  // Performance optimization
  nitro: {
    compressPublicAssets: true,
    sourceMap: false
  },
  
  vite: {
    cacheDir: 'node_modules/.vite-cache',
    build: {
      minify: 'esbuild'
    }
  }
})