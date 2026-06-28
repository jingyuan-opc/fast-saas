<template>
  <div
    class="min-h-screen flex flex-col font-sans text-gray-900 dark:text-primary-50 bg-gray-50 dark:bg-gray-950 selection:bg-primary-500 selection:text-white">

    <div class="relative z-10 flex-1 flex flex-col h-screen">
      <UDashboardGroup>
        <!-- Left Sidebar Navigation -->
        <UDashboardSidebar :default-size="15" :min-size="15" :max-size="25" :ui="{
          footer: 'border-t border-gray-200 dark:border-primary-800',
          wrapper: 'bg-white/80 dark:bg-primary-950/80 backdrop-blur-xl border-r border-gray-200 dark:border-primary-800'
        }">
          <template #header="{ collapsed }">
            <NuxtLink to="/" class="flex-shrink-0 flex items-center">
              <span class="ml-2 font-bold text-gray-900 dark:text-white">
                 {{ appName }}
              </span>
            </NuxtLink>
          </template>

          <template #default="{ collapsed }">
            <UNavigationMenu :collapsed="collapsed" :items="items" orientation="vertical" />
          </template>

          <template #footer="{ collapsed }">
            <UButton :avatar="{
              src: user?.avatar || '/default-avatar.png',
            }" :label="user?.email || ''" color="neutral" variant="ghost" class="w-full" :block="collapsed" />
          </template>
        </UDashboardSidebar>

        <!-- Main Content Area -->
        <UDashboardPanel :default-size="85" class="overflow-x-auto">
          <template #header>
            <UDashboardNavbar title="管理中心" :toggle="{
              color: 'primary',
              variant: 'subtle',
              class: 'rounded-full'
            }" />
          </template>
          <template #body>
            <NuxtPage />
          </template>
        </UDashboardPanel>
      </UDashboardGroup>
    </div>
  </div>
</template>

<script setup lang="ts">
// Set page meta


const authStore = useAuthStore();

// State
const { user } = storeToRefs(authStore);
const appName = useAppConfig().appName


//自定义管理菜单
const items: NavigationMenuItem[] = [
  {
    label: "面板首页",
    icon: "lucide:layout-dashboard",
    to: "/admin",
  },
   {
    label: "运营数据",
    icon: "lucide:line-chart",
    to: "/admin/analytics",
  },
  {
    label: "系统功能",
    icon: "i-lucide-search",
    children: [
      {
        label: "用户查询",
        icon: "i-lucide-users",
        to: "/admin/users",
      },
      {
        label: "订阅查询",
        icon: "i-lucide-credit-card",
        to: "/admin/subscriptions",
      },
      {
        label: "支付查询",
        icon: "i-lucide-receipt",
        to: "/admin/payments",
      },
       {    label: "异步任务",
    icon: "lucide:message-square-text",
    to: "/admin/tasks",
  },
  {
    label: "队列管理",
    icon: "lucide:washing-machine",
    to: "/admin/queues",
  },
  {
    label: "定价计划管理",
    icon: "lucide:subscript",
    to: "/admin/pricing-plans",
  },
  {
    label: "积分包管理",
    icon: "lucide:credit-card",
    to: "/admin/credit-packages",
  },
  {
    label: "AI供应商配置",
    icon: "lucide:cpu",
    to: "/admin/ai-providers",
  },
    ]
  },
 
  {
    label: "网站首页",
    icon: "i-lucide-home",
    to: "/",
    target: "_blank",
  },
  {
    label: "profile",
    icon: "i-lucide-user",
    to: "/profile",
  },
];


</script>

<style scoped>
.big-table{
  min-width:1500px
}
</style>