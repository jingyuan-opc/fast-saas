<!--
 * ai-photos.art - 全栈SaaS应用程序启动模板
 * 版权所有 © 2025 ai-photos.art 作者。保留所有权利。
 *
 * 本文件是ai-photos.art项目的一部分。
 * 根据专有软件许可协议，您只能将本软件用于您自己的业务目的或个人使用。
 * 禁止二次转售源码，禁止作为独立产品或与其他产品捆绑销售。
 * 详情请参阅项目根目录下的LICENSE文件。
-->
<template>
  <header
    class="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 transition-colors duration-300">
    <div class="mx-auto  lg:px-8">
      <div class="flex justify-between items-center h-16">
        <div class="flex items-center gap-6">
          <Logo/>

          <nav class="hidden md:flex md:items-center md:space-x-1">
            <NuxtLink v-for="item in navLinks" :key="item.to" :to="item.to" :class="[
              'inline-flex items-center px-3 py-2 text-sm font-medium rounded-md transition-all duration-200',
              isRouteActive(item.to)
                ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/10'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
            ]" @click="closeMobileMenu">
              {{ t(item.label) }}
              <UIcon v-if="item.children" name="i-lucide:chevron-down" class="w-4 h-4 ml-1" />
            </NuxtLink>
          </nav>
        </div>

        <div class="flex items-center space-x-2">
          <!-- 深色浅色模式切换按钮 -->
          <ClientOnly>
            <UButton variant="ghost" color="neutral" size="sm" square @click="toggleColorMode" :title="$t('nav.toggleTheme')"
              class="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
              <UIcon :name="colorMode.value === 'dark' ? 'lucide:sun' : 'lucide:moon'" class="h-5 w-5" />
            </UButton>
          </ClientOnly>

          <div ref="languageMenuRef" class="relative">
            <UButton variant="ghost" color="neutral" size="sm"
              class="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              @click="toggleLanguageMenu">
              <span class="text-lg leading-none">{{ currentLanguageOption.flag }}</span>
              <span class="hidden sm:inline text-sm font-medium">{{
                currentLanguageOption.label
              }}</span>
              <UIcon name="i-lucide:chevron-down"
                :class="['h-4 w-4 transition-transform duration-200', languageMenuOpen ? 'rotate-180' : '']" />
            </UButton>

            <transition enter-active-class="transition duration-100 ease-out"
              enter-from-class="transform scale-95 opacity-0" enter-to-class="transform scale-100 opacity-100"
              leave-active-class="transition duration-75 ease-in" leave-from-class="transform scale-100 opacity-100"
              leave-to-class="transform scale-95 opacity-0">
              <div v-if="languageMenuOpen"
                class="absolute right-0 mt-2 w-48 z-50 rounded-xl shadow-lg ring-1 ring-black ring-opacity-5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
                <ul class="py-1">
                  <li v-for="option in languageOptions" :key="option.code">
                    <button
                      class="w-full text-left px-4 py-2 text-sm flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                      :class="option.code === locale ? 'text-primary-600 dark:text-primary-400 bg-primary-50/50 dark:bg-primary-900/10' : 'text-gray-700 dark:text-gray-200'"
                      :disabled="option.code === locale" @click="selectLanguage(option.code)">
                      <span class="text-lg leading-none">{{ option.flag }}</span>
                      <span class="font-medium">{{ option.label }}</span>
                      <UIcon v-if="option.code === locale" name="i-lucide:check" class="ml-auto h-4 w-4" />
                    </button>
                  </li>
                </ul>
              </div>
            </transition>
          </div>

          <template v-if="!isAuthenticated">
            <UButton size="sm" to="/auth/login" color="primary" variant="solid"
              class=" font-medium shadow-md shadow-primary-500/20">
              {{ t("nav.login") }}
            </UButton>
          </template>

          <template v-if="isAuthenticated">
            <div ref="profileMenuRef" class="max-md:hidden relative">
              <UButton variant="ghost" color="neutral" size="sm"
                class="pl-1 pr-2 py-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800" @click="toggleProfileMenu">
                <div class="flex items-center gap-2">
                  <img v-if="user?.avatar" :src="user.avatar" alt="avatar"
                    class="h-8 w-8 rounded-full object-cover border border-gray-200 dark:border-gray-700" />
                  <div v-else
                    class="h-8 w-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400">
                    <UIcon name="lucide:user" class="h-5 w-5" />
                  </div>
                  <span
                    class="hidden sm:inline text-sm font-medium text-gray-700 dark:text-gray-200 max-w-[100px] truncate">
                    {{ displayName }}
                  </span>
                  <UIcon name="i-lucide:chevron-down" class="h-4 w-4 text-gray-500 transition-transform duration-200"
                    :class="{ 'rotate-180': profileMenuOpen }" />
                </div>
              </UButton>

              <transition enter-active-class="transition duration-100 ease-out"
                enter-from-class="transform scale-95 opacity-0" enter-to-class="transform scale-100 opacity-100"
                leave-active-class="transition duration-75 ease-in" leave-from-class="transform scale-100 opacity-100"
                leave-to-class="transform scale-95 opacity-0">
                <div v-if="profileMenuOpen"
                  class="absolute right-0 mt-2 w-56 z-50 rounded-xl shadow-lg ring-1 ring-black ring-opacity-5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden">
                  <div
                    class="px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                    <p class="text-sm font-semibold text-gray-900 dark:text-white truncate">{{ user?.email }}</p>
                  </div>
                  <ul class="py-1">
                    <li>
                      <button
                        class="w-full text-left px-4 py-2 text-sm flex items-center gap-3 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                        @click="
                          navigateTo('/profile');
                        closeProfileMenu();
                        ">
                        <UIcon name="lucide:user-circle" class="h-4 w-4 text-gray-400" />
                        <span>{{ $t("nav.profile") }}</span>
                      </button>
                    </li>
                    <li class="border-t border-gray-100 dark:border-gray-700 my-1"></li>
                    <li>
                      <button
                        class="w-full text-left px-4 py-2 text-sm flex items-center gap-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
                        @click="handleLogout">
                        <UIcon name="lucide:log-out" class="h-4 w-4" />
                        <span>{{ $t("nav.logout") }}</span>
                      </button>
                    </li>
                  </ul>
                </div>
              </transition>
            </div>
          </template>

          <UButton variant="ghost" color="neutral" size="sm" icon="lucide:menu" square
            class="md:hidden text-gray-600 dark:text-gray-300" @click="mobileMenuOpen = !mobileMenuOpen" />
        </div>
      </div>
    </div>

    <transition enter-active-class="transition duration-200 ease-out"
      enter-from-class="transform -translate-y-2 opacity-0" enter-to-class="transform translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in" leave-from-class="transform translate-y-0 opacity-100"
      leave-to-class="transform -translate-y-2 opacity-0">
      <div v-if="mobileMenuOpen"
        class="md:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-lg">
        <div class="px-2 pt-2 pb-3 space-y-1">
          <NuxtLink v-for="item in navLinks" :key="item.to" :to="item.to" :class="[
            'block px-3 py-2 rounded-md text-base font-medium transition-colors',
            isRouteActive(item.to)
              ? 'bg-primary-50 dark:bg-primary-900/10 text-primary-600 dark:text-primary-400'
              : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
          ]" @click="closeMobileMenu">
            {{ t(item.label) }}
          </NuxtLink>
        </div>

        <div class="pt-4 pb-3 border-t border-gray-200 dark:border-gray-700">
          <!-- 移动端深色浅色模式切换 -->
          <div class="px-2 mb-2">
            <button
              class="w-full flex items-center px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              @click="toggleColorMode">
              <UIcon :name="colorMode.value === 'dark' ? 'lucide:sun' : 'lucide:moon'"
                class="h-5 w-5 mr-3 text-gray-500" />
              <span>{{ $t('nav.toggleTheme') }}</span>
            </button>
          </div>

          <div v-if="!isAuthenticated" class="px-2 space-y-1">
            <NuxtLink to="/auth/login"
              class="block w-full text-center px-4 py-2 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors shadow-sm"
              @click="closeMobileMenu">
              {{ t("nav.login") }}
            </NuxtLink>
          </div>

          <div v-else class="px-2 space-y-1">
            <div class="flex items-center px-3 py-2 mb-2">
              <img v-if="user?.avatar" :src="user.avatar" alt="avatar"
                class="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-gray-700" />
              <div v-else
                class="h-10 w-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400">
                <UIcon name="lucide:user" class="h-6 w-6" />
              </div>
              <div class="ml-3">
                <div class="text-base font-medium text-gray-800 dark:text-white">{{ displayName }}</div>
                <div class="text-sm font-medium text-gray-500 dark:text-gray-400">{{ user?.email }}</div>
              </div>
            </div>

            <NuxtLink to="/profile"
              class="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              @click="closeMobileMenu">
              <div class="flex items-center">
                <UIcon name="lucide:user-circle" class="h-5 w-5 mr-3 text-gray-400" />
                {{ t("nav.profile") }}
              </div>
            </NuxtLink>

            <button
              class="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors"
              @click="handleLogout">
              <div class="flex items-center">
                <UIcon name="lucide:log-out" class="h-5 w-5 mr-3" />
                {{ t("nav.logout") }}
              </div>
            </button>
          </div>
        </div>
      </div>
    </transition>
  </header>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import {
  useI18n,
  useAuthStore,
  useRoute,
  useColorMode,
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
  navigateTo,
} from "#imports";
const { locale, setLocale, locales, t } = useI18n();
const auth = useAuthStore();
const { isAuthenticated, user } = storeToRefs(auth);
const { logout } = auth;
const route = useRoute();
const colorMode = useColorMode();

const mobileMenuOpen = ref(false);

const languageMeta: Record<string, { label: string; flag: string }> = {
  en: { label: "English", flag: "🇺🇸" },
  zh: { label: "中文", flag: "🇨🇳" },
  ja: { label: "日本語", flag: "🇯🇵" },
  fr: { label: "Français", flag: "🇫🇷" },
  de: { label: "Deutsch", flag: "🇩🇪" },
};

const languageOptions = computed(() => {
  const localeList = Array.isArray(locales.value) ? locales.value : [];

  if (!localeList.length) {
    return Object.entries(languageMeta).map(([code, meta]) => ({
      code,
      ...meta,
    }));
  }

  return localeList.map((entry: any) => {
    const code = typeof entry === "string" ? entry : entry.code;
    const meta = languageMeta[code as keyof typeof languageMeta] || {
      label:
        typeof entry === "object" && entry?.name
          ? entry.name
          : code?.toUpperCase?.() || code,
      flag: "🌐",
    };

    return {
      code,
      label: meta.label,
      flag: meta.flag,
    };
  });
});

const currentLanguageOption = computed(
  () =>
    languageOptions.value.find((option) => option.code === locale.value) ||
    languageOptions.value[0] || { flag: "🌐", label: locale.value }
);

const languageMenuOpen = ref(false);
const languageMenuRef = ref<HTMLElement | null>(null);
const profileMenuOpen = ref(false);
const profileMenuRef = ref<HTMLElement | null>(null);

const toggleLanguageMenu = () => {
  languageMenuOpen.value = !languageMenuOpen.value;
};

const closeLanguageMenu = () => {
  languageMenuOpen.value = false;
};

const selectLanguage = (code: string) => {
  if (code === locale.value) {
    closeLanguageMenu();
    return;
  }

  if (languageOptions.value.some((option) => option.code === code)) {
    //console.log("setLocal:", code);
    setLocale(code as typeof locale.value);
  }
  closeLanguageMenu();
};

const toggleProfileMenu = () => {
  profileMenuOpen.value = !profileMenuOpen.value;
};

const closeProfileMenu = () => {
  profileMenuOpen.value = false;
};

const onClickOutside = (event: MouseEvent) => {
  const target = event.target as Node;
  if (languageMenuRef.value && !languageMenuRef.value.contains(target)) {
    closeLanguageMenu();
  }
  if (profileMenuRef.value && !profileMenuRef.value.contains(target)) {
    closeProfileMenu();
  }
};

onMounted(() => {
  window.addEventListener("click", onClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener("click", onClickOutside);
});



const navLinks = computed(() => [
  { to: "/", label: "nav.home" },
  { to: "/chat", label: "nav.chat" },
  { to: "/ai-image-demo", label: "nav.aiImage" },
  { to: "/pricing", label: "nav.pricing" },
    { to: "/ai-sessions", label: "nav.aiHistory" },
    { to: "/admin", label: "nav.admin" },
    { to: "/tech", label: "nav.tech" }
]);

const displayName = computed(() => {
  const u = user.value;
  if (!u) return t("nav.profile");
  return u.nickname || u.email || t("nav.profile");
});

const isRouteActive = (path: string) => {
  //console.log("route.path:", route.path);
  if (path === "/" || path.startsWith("/#")) {
    return route.path === "/";
  }
  return route.path === path || route.path.startsWith(`${path}/`);
};

const closeMobileMenu = () => {
  mobileMenuOpen.value = false;
};

const toggleColorMode = () => {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark';
};

const handleLogout = async () => {
  closeMobileMenu();
  await logout();
};

watch(
  () => route.fullPath,
  () => {
    closeMobileMenu();
  }
);
</script>