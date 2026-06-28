<template>
  <div class="multi-file-preview">
    <!-- 图片网格 -->
    <div class="image-grid">
      <div v-for="(image, imgIndex) in displayImages" :key="imgIndex" class="relative group">
        <img style="max-height: 250px;" :src="getImageUrl(image)" :alt="`图片 ${imgIndex + 1}`"
          class="w-full rounded-lg shadow-sm cursor-pointer object-contain transition-transform hover:scale-[1.02]"
          @click="openGallery(imgIndex)" />
    
          <!-- <Icon name="lucide:download" color="primary" class="w-4 h-4 mr-2"  @click="downloadImage(displayImages[imgIndex], imgIndex)"/>
     -->
      </div>
    </div>


    <!-- 下载全部按钮 -->
    <div v-if="displayImages.length > 1" class="mt-4 flex justify-end">
      <UButton color="primary" variant="outline" @click="downloadAll">
            {{ $t('filePreview.downloadAllSimple') }}
      </UButton>
    </div>

    <!-- 长按保存提示 -->
    <div v-if="isMobile" class="mt-4 text-center text-sm text-gray-900 md:hidden dark:text-gray-200">
      {{ $t('filePreview.longPressSave') }}
    </div>

    <!-- 画廊模态框 -->
    <UModal v-model:open="galleryOpen" :title="$t('filePreview.imageGallery')" :ui="{ content: 'max-w-2xl' }">
      <template #body>
        <div class="gallery-modal">
          <!-- 图片轮播 -->
          <div class="relative mb-4">
            <img :src="getOriginalUrl(displayImages[galleryIndex])" :alt="`画廊图片 ${galleryIndex + 1}`"
              class="w-full h-auto rounded-lg shadow-md" />

            <!-- 导航按钮 -->
            <UButton v-if="displayImages.length > 1" color="neutral" variant="solid" size="sm"
              class="absolute left-2 top-1/2 -translate-y-1/2" @click="previousImage">
              <Icon name="lucide:chevron-left" class="w-5 h-5" />
            </UButton>
            <UButton v-if="displayImages.length > 1" color="neutral" variant="solid" size="sm"
              class="absolute right-2 top-1/2 -translate-y-1/2"
              @click="nextImage">
              <Icon name="lucide:chevron-right" class="w-5 h-5" />
            </UButton>
          </div>

          <!-- 图片信息和操作 -->
          <div class="flex items-center justify-between">
            <div class="text-sm text-gray-500">
              {{ galleryIndex + 1 }} / {{ displayImages.length }}
            </div>
            <div class="flex space-x-2">
              <UButton color="primary" variant="outline" size="sm"
                @click="downloadImage(displayImages[galleryIndex], galleryIndex)">
                <Icon name="lucide:download" class="w-4 h-4 mr-2" />
                {{ $t('filePreview.download') }}
              </UButton>
              <UButton v-if="displayImages.length > 1" color="primary" variant="outline" size="sm" @click="downloadAll">
                <Icon name="lucide:download" class="w-4 h-4 mr-2" />
                {{ $t('filePreview.downloadAllSimple') }}
              </UButton>
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {  isMobileOrTablet } from '~~/shared/utils/device-detector'

// Props
const props = defineProps<{
  images: any[]
  // 支持不同格式的图片数据
  // 格式1: [{ url: '...', thumbnail: '...' }]
  // 格式2: [{ original: { url: '...' }, thumbnail: { url: '...' } }]
  // 格式3: ['url1', 'url2', 'url3']
}>()

// Emits
const emit = defineEmits<{
  'download-all': []
}>()

const isMobile = computed(() => isMobileOrTablet(window.navigator.userAgent))
console.log(window.navigator.userAgent,',isMobile:',isMobile.value)
// 响应式数据
const galleryOpen = ref(false)
const galleryIndex = ref(0)

// 计算属性
const displayImages = computed(() => {
  return props.images || []
})

// 方法：获取图片URL
const getImageUrl = (image: any): string => {
  if (typeof image === 'string') {
    return image
  }
  if (image.thumbnail?.url) {
    return image.thumbnail.url
  }
  if (image.url) {
    return image.url
  }
  if (image.original?.url) {
    return image.original.url
  }
  return ''
}

// 方法：获取原始图片URL
const getOriginalUrl = (image: any): string => {
  if (typeof image === 'string') {
    return image
  }
  if (image.original?.url) {
    return image.original.url
  }
  if (image.url) {
    return image.url
  }
  if (image.thumbnail?.url) {
    return image.thumbnail.url
  }
  return ''
}

// 方法：打开画廊
const openGallery = (index: number) => {
  galleryIndex.value = index
  galleryOpen.value = true
}

// 方法：上一张图片（循环切换）
const previousImage = () => {
  if (displayImages.value.length <= 1) return
  galleryIndex.value = galleryIndex.value === 0 
    ? displayImages.value.length - 1 
    : galleryIndex.value - 1
}

// 方法：下一张图片（循环切换）
const nextImage = () => {
  if (displayImages.value.length <= 1) return
  galleryIndex.value = galleryIndex.value === displayImages.value.length - 1 
    ? 0 
    : galleryIndex.value + 1
}

// 方法：下载单个图片
const downloadImage = (image: any, index: number) => {
  const imageUrl = getOriginalUrl(image)
  if (!imageUrl) return

  // 创建一个隐藏的a标签
  const link = document.createElement('a')
  link.href = imageUrl
  link.download = `image-${index + 1}.png`

  // 对于跨域图片，需要先转换为blob再下载
  fetch(imageUrl)
    .then(response => response.blob())
    .then(blob => {
      const blobUrl = URL.createObjectURL(blob)
      link.href = blobUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      // 释放blob URL
      URL.revokeObjectURL(blobUrl)
    })
    .catch(error => {
      console.error('下载失败:', error)
      // 显示 toast 提示用户允许浏览器下载
      const toast = useToast()
      toast.add({
        title: '下载失败',
        description: '请允许浏览器下载本网站图片，或尝试长按图片保存到相册',
        color: 'error',
        duration: 5000
      })

      // 降级方案：直接点击下载
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    })
}

// 方法：下载全部图片
const downloadAll = async () => {
  for (let i = 0; i < displayImages.value.length; i++) {
    const image = displayImages.value[i]
    // 稍微延迟一下，避免浏览器阻止多个下载
    await new Promise(resolve => setTimeout(resolve, 200))
    downloadImage(image, i)
  }
}
</script>

<style scoped>
.image-grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
}

/* 响应式布局 */
@media (max-width: 767px) {
  .image-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 768px) and (max-width: 1023px) {
  .image-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .image-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* 图片过渡效果 */
img {
  transition: all 0.3s ease;
}

/* 画廊模态框样式 */
.gallery-modal {
  max-width: 100%;
}

.gallery-modal img {
  max-height: 80vh;
  object-fit: contain;
}
</style>