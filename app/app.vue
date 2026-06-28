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
  <UApp :toaster="toaster" :locale="locales[locale]">
    <div class="min-h-screen flex flex-col">
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </div>
  </UApp>
</template>
<script setup lang="ts">
import * as locales from "@nuxt/ui/locale";
const { locale } = useI18n();

const appConfig = useAppConfig();
const toaster = appConfig.toaster;
const auth = useAuthStore();

useHead({
  script: [{ src: 'https://hm.baidu.com/hm.js?218d5559bad1a4878c9426e39d57e375', tagPosition: 'bodyClose',defer: true }],
})

onMounted(async () => {
  await auth.init();
});
</script>
