<template>
    <TheHeader />
  <div class="flex flex-1" >
    <!-- Sidebar -->
    <aside
      class="bg-white/80 dark:bg-gray-900/90 shadow-sm transition-all duration-300 ease-in-out relative border-r border-gray-200 dark:border-gray-700"
      :class="isCollapsed ? 'w-16' : 'w-40'"
    >
      <!-- Collapse/Expand Button -->
      <button style="top: 300px; right: 0; cursor:pointer"
        class="absolute  z-10 rounded-full p-1  transition-shadow"
        @click="toggleSidebar"
      >
        <UIcon
          name="lucide:chevrons-right-left"
          class="h-5 w-5 text-primary"
        />
      </button>

      <nav class="mt-5 px-2">
        <div class="space-y-1">
          <NuxtLink
            to="/profile"
            class="group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-200"
            :class="[
              useRoute().path=='/profile'
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700',
              isCollapsed ? 'justify-center' : 'justify-start'
            ]"
            :title="isCollapsed ? $t('sidebar.credits') : ''"
          >
            <UIcon name="lucide:credit-card" :class="isCollapsed ? 'h-5 w-5' : 'mr-3 h-5 w-5'" />
            <span v-if="!isCollapsed">{{ $t('sidebar.credits') }}</span>
          </NuxtLink>

          <NuxtLink
            to="/profile/subscription"
            class="group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-200"
            :class="[
              useRoute().path.startsWith('/profile/subscription')
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700',
              isCollapsed ? 'justify-center' : 'justify-start'
            ]"
            :title="isCollapsed ? $t('sidebar.subscription') : ''"
          >
            <UIcon name="lucide:subscript" :class="isCollapsed ? 'h-5 w-5' : 'mr-3 h-5 w-5'" />
            <span v-if="!isCollapsed">{{ $t('sidebar.subscription') }}</span>
          </NuxtLink>

          <NuxtLink
            to="/profile/billing"
            class="group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-200"
            :class="[
              useRoute().path.startsWith('/profile/billing')
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700',
              isCollapsed ? 'justify-center' : 'justify-start'
            ]"
            :title="isCollapsed ? $t('sidebar.billing') : ''"
          >
            <UIcon name="lucide:circle-dollar-sign" :class="isCollapsed ? 'h-5 w-5' : 'mr-3 h-5 w-5'" />
            <span v-if="!isCollapsed">{{ $t('sidebar.billing') }}</span>
          </NuxtLink>

          <NuxtLink
            to="/profile/settings"
            class="group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-all duration-200"
            :class="[
              useRoute().path=='/profile/settings'
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700',
              isCollapsed ? 'justify-center' : 'justify-start'
            ]"
            :title="isCollapsed ? $t('sidebar.setting') : ''"
          >
            <UIcon name="lucide:circle-user" :class="isCollapsed ? 'h-5 w-5' : 'mr-3 h-5 w-5'" />
            <span v-if="!isCollapsed">{{ $t('sidebar.setting') }}</span>
          </NuxtLink>
        </div>
      </nav>
    </aside>
    <main class="flex-1 transition-all duration-300 ease-in-out px-4 mb-2 overflow-x-auto">
      <NuxtPage />
    </main>
  </div>
</template>

<script setup lang="ts">


// Sidebar collapse state - use localStorage to persist state
const isCollapsed = ref(false);

// Initialize sidebar state from localStorage
onMounted(() => {
  const savedState = localStorage.getItem('sidebar-collapsed');
  if (savedState !== null) {
    isCollapsed.value = savedState === 'true';
  }
});

// Toggle sidebar function
const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
  localStorage.setItem('sidebar-collapsed', isCollapsed.value.toString());
};


</script>

<style scoped>
*{
  box-sizing: border-box;
}
</style>