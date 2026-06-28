<template>
  <footer class="mt-10 border-t border-gray-200 dark:border-gray-700">
      <div class="p-5">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
          <!-- Brand Section -->
          <div class="space-y-2">
            <div class="flex items-center gap-2">
                       
              <span class="text-lg font-bold text-gray-900 dark:text-white"
                >{{appName}}</span
              >
            </div>
            <p class="text-xs text-gray-600 dark:text-gray-400 max-w-xs">
              {{ $t("footer.description") }}
            </p>
          </div>

          <!-- Quick Links -->
          <div class="space-y-2">
            <h3
              class="text-xs font-semibold tracking-wider uppercase text-gray-700 dark:text-gray-300"
            >
              {{ $t("footer.quickLinks") }}
            </h3>
            <ul class="space-y-1">
              <li>
                <NuxtLink
                  to="https://www.fast-saas.top"
                  target="_blank"
                  class="link-underline text-xs text-gray-600 dark:text-gray-400"
                >
                  Fast Saas
                </NuxtLink>
              </li>
              <li>
                <NuxtLink
                  to="/about"
                  class="link-underline text-xs text-gray-600 dark:text-gray-400"
                >
                  {{ $t("footer.about") }}
                </NuxtLink>
              </li>
            </ul>
          </div>

          <!-- Legal & Support -->
          <div class="space-y-2">
            <h3
              class="text-xs font-semibold tracking-wider uppercase text-gray-700 dark:text-gray-300"
            >
              {{ $t("footer.support") }}
            </h3>
            <ul class="space-y-1">
              <li>
                <NuxtLink
                  to="/terms"
                  class="link-underline text-xs text-gray-600 dark:text-gray-400"
                >
                  {{ $t("footer.terms") }}
                </NuxtLink>
              </li>
              <li>
                <NuxtLink
                  to="/privacy"
                  class="link-underline text-xs text-gray-600 dark:text-gray-400"
                >
                  {{ $t("footer.privacy") }}
                </NuxtLink>
              </li>
              <li>
                <a
                  href="mailto:support@ai-photos.art.com"
                  class="link-underline text-xs text-gray-600 dark:text-gray-400"
                >
                  support@ai-photos.art
                </a>
              </li>
            </ul>
          </div>
        </div>

        <!-- Built with Fast SaaS -->
        <div class="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div class="text-center">
            <p class="text-xs text-gray-500 dark:text-gray-400">
              {{ $t('footer.builtWith') }}
              <a
                href="https://www.fast-saas.top/"
                target="_blank"
                rel="noopener noreferrer"
                class="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Fast SaaS
              </a>
              ❤️
            </p>
          </div>
        </div>
      </div>
  
  </footer>
</template>

<script setup lang="ts">
const appName = useAppConfig().appName
</script>