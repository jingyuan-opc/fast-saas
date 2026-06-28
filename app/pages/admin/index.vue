<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex items-center justify-between">
     
      <UButton @click="refreshData" :loading="loading" variant="outline">
        <Icon name="lucide:refresh-cw" class="w-4 h-4" />
        刷新
      </UButton>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <!-- Total Users -->
      <UCard>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">
              总用户数
            </p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ dashboardData?.users?.total || 0 }}
            </p>
          </div>
          <div class="bg-blue-100 dark:bg-blue-900 p-3 rounded-lg">
            <Icon name="lucide:users" class="w-6 h-6 text-blue-600 dark:text-blue-300" />
          </div>
        </div>
      </UCard>

      <!-- Active Subscriptions -->
      <UCard>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">
              总订阅数
            </p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ dashboardData?.stats?.subscriptions || 0 }}
            </p>
          </div>
          <div class="bg-green-100 dark:bg-green-900 p-3 rounded-lg">
            <Icon name="lucide:credit-card" class="w-6 h-6 text-green-600 dark:text-green-300" />
          </div>
        </div>
      </UCard>

      <!-- Total Credits -->
      <UCard>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">
              总支付数
            </p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ formatNumber(dashboardData?.stats?.payments || 0) }}
            </p>
          </div>
          <div class="bg-yellow-100 dark:bg-yellow-900 p-3 rounded-lg">
            <Icon name="lucide:coins" class="w-6 h-6 text-yellow-600 dark:text-yellow-300" />
          </div>
        </div>
      </UCard>

      <!-- Total Credits -->
      <UCard>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">
              总异步任务数
            </p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">
              {{ formatNumber(dashboardData?.stats?.totalTasks || 0) }}
            </p>
          </div>
          <div class="bg-yellow-100 dark:bg-yellow-900 p-3 rounded-lg">
            <Icon name="lucide:coins" class="w-6 h-6 text-yellow-600 dark:text-yellow-300" />
          </div>
        </div>
      </UCard>
    </div>


  </div>
</template>

<script setup lang="ts">
import type { AdminDashboardData } from "@@/shared/types/admin";

// Composables
const { $api } = useNuxtApp();

// State
const loading = ref(false);
const dashboardData = ref<AdminDashboardData | null>(null);

// Format large numbers
const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
};

// Fetch dashboard data
const fetchDashboardData = async () => {
  try {
    loading.value = true;
    const data = await $api.get<AdminDashboardData>("/api/admin/dashboard");
    dashboardData.value = data;
  } catch (error: any) {
    console.error("Failed to fetch dashboard data:", error);
    // Error is handled by the API plugin
  } finally {
    loading.value = false;
  }
};

// Refresh data
const refreshData = () => {
  fetchDashboardData();
};

// Load data on mount
onMounted(() => {
  fetchDashboardData();
});

// Set page meta
definePageMeta({
  layout: "admin",
});
</script>