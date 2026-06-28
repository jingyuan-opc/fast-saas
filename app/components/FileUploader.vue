<template>
  <div class="file-uploader">
    <!-- 上传区域 -->
    <div
      class="relative border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center transition-all duration-200 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 cursor-pointer"
      :class="{ 'opacity-50 cursor-not-allowed': disabled }" @click="!disabled && fileInputRef?.click()">
      <input ref="fileInputRef" type="file" :accept="allowedTypes.join(',')" :multiple="multiple && !isAvatar"
        class="sr-only" :disabled="disabled" @change="handleFileChange" />

      <div class="space-y-2">
        <div class="flex justify-center">
          <div class="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-full">
            <Icon name="lucide:cloud-upload" class="h-8 w-8 text-primary-600 dark:text-primary-400" />
          </div>
          
        </div>

        <UButton variant="outline" size="sm" :disabled="disabled" @click.stop="fileInputRef?.click()">
          <Icon name="lucide:paperclip" class="h-4 w-4" />
          {{ $t('fileUpload.selectFile') }}
        </UButton>
      </div>

    </div>

    <!-- Image Requirements -->
    <div class="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mt-2">
      <h4 class="font-medium text-sm mb-2">{{ $t('fileUpload.imageRequirements') }}：</h4>
      <ul class="text-xs text-gray-600 dark:text-gray-400 space-y-1">
        <li class="flex items-center gap-1">
          <Icon name="lucide:circle-check" class="h-3 w-3 text-green-500" />
          {{$t('fileUpload.supportedImageFormats', {
            allowedTypes: allowedTypes.map(type =>
              type.split('/')[1].toUpperCase()).join('、')
          })}}
        </li>
        <li class="flex items-center gap-1">
          <Icon name="lucide:circle-check" class="h-3 w-3 text-green-500" />
          {{ $t('fileUpload.maxImageSize', { maxSize }) }}
        </li>
      </ul>
    </div>

    <!-- 上传进度 -->
    <div v-if="uploading" class="mt-4">
      <UProgress :value="uploadProgress.percent" :label="`${$t('fileUpload.uploading')}: ${Math.floor(uploadProgress.percent)}%`" color="primary"
        class="h-2" />
    </div>

    <!-- 已上传图片列表 -->
    <div v-if="modelValue.length > 0" class="mt-4" :class="isAvatar ? '' : 'flex gap-5 justify-center'">
      <div v-for="(image, index) in modelValue" :key="index" class="relative group"
        :class="isAvatar ? 'flex justify-center' : ''">
        <img :src="image.url" :alt="isAvatar ? '头像预览' : `已上传图片 ${index + 1}`"
          :class="isAvatar ? 'h-20 w-20 rounded-full object-cover ring-4 ring-primary-500/20' : 'object-cover w-40 rounded-lg shadow-sm'" />
        <UButton size="2xs" color="warning" variant="outline" class="absolute top-2 right-2" @click="removeFile(index)">
          <Icon name="lucide:x" class="w-3 h-3" />
        </UButton>
       
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Ref } from 'vue'
import { uploadToQiniu } from '../utils/qiniu-upload'
const { appIdentity } = useRuntimeConfig().public

// Props
const props = withDefaults(defineProps<{
  modelValue: { url: string; file: File }[]
  maxSize?: number
  allowedTypes?: string[]
  targetFolder?: string
  multiple?: boolean
  disabled?: boolean
  isAvatar?: boolean
  userId?: string
}>(), {
  maxSize: 5,
  allowedTypes: () => ['image/jpeg', 'image/png'],
  targetFolder: '',
  multiple: true,
  disabled: false,
  isAvatar: false,
  userId: ''
})

// Emits
const emit = defineEmits<{
  'update:modelValue': [value: { url: string; file: File }[]]
  'upload-complete': [result: { url: string; key: string; hash: string; file: File }]
  'upload-error': [error: Error]
}>()

// 响应式数据
const { $api } = useNuxtApp()
const toast = useToast()

const fileInputRef = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadProgress = ref({ percent: 0 })

// 生成缩略图
const generateThumbnail = (file: File, maxSize: number = 400): Promise<File> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      reject(new Error('Canvas not supported'))
      return
    }

    img.onload = () => {
      // Calculate new dimensions
      let { width, height } = img
      let ratio = Math.min(maxSize / width, maxSize / height)

      // If image is smaller than maxSize, keep original size
      if (ratio > 1) {
        ratio = 1
      }

      width = width * ratio
      height = height * ratio

      // Set canvas dimensions
      canvas.width = width
      canvas.height = height

      // Draw and compress
      ctx.drawImage(img, 0, 0, width, height)

      // Convert to blob with 0.8 quality
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate thumbnail'))
            return
          }

          // Create new file from blob
          const thumbnailFile = new File([blob], file.name, {
            type: 'image/jpeg',
            lastModified: Date.now()
          })

          resolve(thumbnailFile)
        },
        'image/jpeg',
        0.8
      )
    }

    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = URL.createObjectURL(file)
  })
}

// 方法
const handleFileChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])

  if (files.length === 0) return

  // 验证文件大小和格式
  for (const file of files) {
    if (!validateFile(file)) {
      continue
    }
    await uploadFile(file)
  }

  // 清空文件输入，允许重复选择相同文件
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const validateFile = (file: File): boolean => {
  // 验证文件大小
  if (file.size > props.maxSize * 1024 * 1024) {
    toast.add({

      description: `${file.name} 超过 ${props.maxSize}MB 限制`,
      color: 'error'
    })
    return false
  }

  // 验证文件类型
  if (!props.allowedTypes.includes(file.type)) {
    toast.add({
      title: '文件格式不支持',
      description: `${file.name} 不是支持的格式`,
      color: 'error'
    })
    return false
  }

  return true
}

const uploadFile = async (file: File) => {
  try {
    uploading.value = true

    let fileToUpload = file

    // 如果是头像，生成缩略图
    if (props.isAvatar) {

      fileToUpload = await generateThumbnail(file, 350)
    }

    // 上传到七牛云
    const key = `${appIdentity}/${props.targetFolder}${new Date().getTime()}${fileToUpload.name}`

    const { url, key: uploadedKey, hash } = await uploadToQiniu($api, fileToUpload, {
      key: key,
      onProgress: (progress: { loaded: number; total: number; percent: number }) => {
        uploadProgress.value = progress
      }
    })

    // 添加到已上传列表
    const newFile = { url, file: fileToUpload }
    let updatedFiles = [...props.modelValue, newFile]

    // 如果是头像，只保留一张
    if (props.isAvatar) {
      updatedFiles = [newFile]
    }

    emit('update:modelValue', updatedFiles)

    // 触发上传完成事件
    emit('upload-complete', { url, key: uploadedKey, hash, file: fileToUpload })

    // toast.add({
    //   title: $t('fileUpload.success'),
    //   color: 'success'
    // })
  } catch (error: any) {
    console.error('上传失败:', error)
    emit('upload-error', error)
    toast.add({
      title: $t('fileUpload.error'),
      color: 'error'
    })
  } finally {
    uploading.value = false
  }
}

const removeFile = (index: number) => {
  const updatedFiles = [...props.modelValue]
  updatedFiles.splice(index, 1)
  emit('update:modelValue', updatedFiles)
}

const clearFiles = () => {
  emit('update:modelValue', [])
}

// 暴露方法给父组件
defineExpose({
  uploadFile,
  removeFile,
  clearFiles
})
</script>

<style scoped>
/* 页面样式 */
</style>