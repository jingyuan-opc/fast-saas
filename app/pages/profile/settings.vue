<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="p-5">
      <p class="text-xl font-bold text-gray-900 dark:text-white">{{ $t('profileSettings.subtitle') }}</p>
    </div>

    <div class="grid gap-6 grid-cols-1 lg:grid-cols-3">
      <!-- Left Column - Profile Overview -->
      <div class="lg:col-span-1">
        <div class="glass-card sticky top-8">
          <div class="p-8">
            <!-- Avatar Section -->
            <div class="text-center mb-8">
              <div class="relative inline-block mb-6">
                <img style="width:120px;height:120px" :src="profile.avatar || '/default-avatar.png'"
                  class="rounded-full object-cover border-4 border-white shadow-lg">
                <UButton
                  size="lg"
                  color="primary"
                  variant="solid"
                  class="absolute bottom-0 right-0 rounded-full p-2 shadow-lg hover:scale-110 transition-transform"
                  @click="showAvatarModal = true"
                >
                  <UIcon name="i-lucide-camera" class="h-4 w-4" />
                </UButton>
              </div>
              <h2 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {{ profile.nickname || $t('profileSettings.nickname') }}
              </h2>
              <p class="text-gray-500 dark:text-gray-400">{{ profile.email }}</p>
            </div>

            <!-- User Stats -->
            <div class="space-y-4 pt-6 border-t border-gray-200 dark:border-gray-700">
              <div class="flex items-center justify-between">
                <span class="text-gray-500 dark:text-gray-400">{{ $t('profileSettings.memberSince') }}</span>
                <span class="text-gray-700 dark:text-gray-300 font-medium">{{ formatDate(profile.createdAt) }}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-gray-500 dark:text-gray-400">{{ $t('profileSettings.lastLogin') }}</span>
                <span class="text-gray-700 dark:text-gray-300 font-medium">{{ formatDate(profile.lastLoginAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column - Settings Forms -->
      <div class="lg:col-span-2 space-y-8">
        <!-- Personal Information -->
        <div class="glass-card">
          <div class="p-8">
            <div class="flex items-center gap-3 mb-8">
              <UIcon name="lucide:circle-user" class="h-6 w-6 text-primary-500" />
              <h3 class="text-xl font-semibold text-gray-900 dark:text-white">{{ $t('profileSettings.personalInfo') }}</h3>
            </div>

            <UForm :state="editState" class="space-y-6" @submit="saveProfile">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <UFormField :label="$t('profileSettings.emailAddress')" name="email">
                  <UInput :model-value="profile.email" disabled icon="lucide:mail"
                    class="bg-gray-50 dark:bg-gray-800/50" />
                  <template #hint>
                    <span class="text-xs text-gray-500 dark:text-gray-400">{{ $t('profileSettings.emailNotChangeable') }}</span>
                  </template>
                </UFormField>

                <UFormField :label="$t('profileSettings.nickname')" name="nickname" required>
                  <UInput v-model="editState.nickname" :placeholder="$t('profileSettings.enterNickname')"
                    icon="lucide:circle-user" />
                </UFormField>
              </div>

              <div class="flex justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                <UButton variant="outline" @click="resetEdit" class="px-6">
                  {{ $t('profileSettings.reset') }}
                </UButton>
                <UButton type="submit" :loading="savingProfile" color="primary" class="px-6">
                  {{ $t('profileSettings.save') }}
                </UButton>
              </div>
            </UForm>
          </div>
        </div>

        <!-- Security Settings -->
        <div class="glass-card">
          <div class="p-8">
            <div class="flex items-center gap-3 mb-8">
              <UIcon name="i-lucide-shield" class="h-6 w-6 text-primary-500" />
              <h3 class="text-xl font-semibold text-gray-900 dark:text-white">{{ $t('profileSettings.securitySettings') }}</h3>
            </div>

            <UForm :state="passwordForm" class="space-y-6" @submit="changePassword">
            <UFormField :label="$t('profileSettings.currentPassword')" name="currentPassword" required
              :hint="$t('profileSettings.enterCurrentPassword')">
              <UInput v-model="passwordForm.currentPassword" type="password"
                :placeholder="$t('profileSettings.enterCurrentPassword')" icon="lucide:lock" />
            </UFormField>

            <UFormField :label="$t('profileSettings.newPassword')" name="newPassword" required
              :hint="$t('profileSettings.passwordRequirements')">
              <UInput v-model="passwordForm.newPassword" type="password"
                :placeholder="$t('profileSettings.enterNewPassword')" icon="lucide:lock" />
              <!-- 密码强度指示器 -->
              <div v-if="passwordForm.newPassword" class="mt-3 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div class="flex items-center gap-2 mb-2">
                  <div class="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div class="h-full transition-all duration-300" :class="passwordStrengthColor"
                      :style="{ width: `${passwordStrengthPercentage}%` }" />
                  </div>
                  <span class="text-xs font-medium" :class="passwordStrengthTextColor">{{ passwordStrengthText }}</span>
                </div>
                <div class="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                  <div class="flex items-center gap-2" :class="{ 'text-primary-500 dark:text-primary-400': hasMinLength }">
                    <UIcon :name="hasMinLength ? 'lucide:circle-check' : 'lucide:x'" class="h-3 w-3" />
                    <span>{{ $t('profileSettings.passwordLengthRequirement') }}</span>
                  </div>
                  <div class="flex items-center gap-2" :class="{ 'text-primary-500 dark:text-primary-400': hasTwoTypes }">
                    <UIcon :name="hasTwoTypes ? 'lucide:circle-check' : 'lucide:x'" class="h-3 w-3" />
                    <span>{{ $t('profileSettings.passwordComplexityRequirement') }}</span>
                  </div>
                </div>
              </div>
            </UFormField>

            <UFormField :label="$t('profileSettings.confirmNewPassword')" name="confirmPassword" required
              :hint="passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword ? $t('profileSettings.passwordMismatch') : $t('profileSettings.reenterNewPassword')"
              :ui="{ hint: { color: passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword ? 'error' : 'gray' } }">
              <UInput v-model="passwordForm.confirmPassword" type="password"
                :placeholder="$t('profileSettings.confirmNewPasswordPlaceholder')" icon="lucide:lock"
                :color="passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword ? 'error' : undefined" />
            </UFormField>

            <div class="flex justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
              <UButton variant="outline" @click="resetPassword" class="px-6">
                {{ $t('profileSettings.reset') }}
              </UButton>
              <UButton type="submit" :loading="changingPassword" color="primary"
                :disabled="!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword"
                class="px-6">
                {{ $t('profileSettings.update') }}
              </UButton>
            </div>
          </UForm>
          </div>
        </div>
      </div>
    </div>

    <!-- Avatar Upload Modal -->
    <UModal v-model:open="showAvatarModal">
      <template #content>
        <div class="glass-card">
          <!-- Header -->
          <div class="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div class="flex items-center gap-3">
              <Icon name="lucide:image" class="h-5 w-5 text-primary-500" />
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">{{ $t('profileSettings.changeAvatar') }}</h3>
            </div>
            <UButton variant="ghost" size="sm" icon="lucide:x" @click="closeAvatarModal" />
          </div>

          <!-- Content -->
          <div class="p-6 space-y-6">
            <!-- Avatar Preview -->
            <div class="flex justify-center">
              <div v-if="avatarFiles.length > 0" class="relative group">
                <img :src="avatarFiles[0].url" :alt="profile.nickname || profile.email"
                  class="h-20 w-20 rounded-full object-cover ring-4 ring-primary-500/20 transition-all duration-300 group-hover:ring-primary-500/40">
              </div>
              <div v-else class="relative group">
                <img :src="profile.avatar || '/default-avatar.png'" :alt="profile.nickname || profile.email"
                  class="h-20 w-20 rounded-full object-cover ring-4 ring-primary-500/20 transition-all duration-300 group-hover:ring-primary-500/40">
              </div>
            </div>

            <div class="space-y-4">
              <!-- Upload Area with FileUploader Component -->
              <FileUploader v-model="avatarFiles" :is-avatar="true" :max-size="2"
                :allowed-types="['image/jpeg', 'image/png']" target-folder="avatars/" :multiple="false"
                @upload-complete="handleAvatarUploadComplete" @upload-error="handleAvatarUploadError" />
            </div>
          </div>

          <!-- Footer -->
          <div class="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
            <UButton variant="outline" @click="closeAvatarModal">
              {{ $t('profileSettings.cancel') }}
            </UButton>
            <UButton :disabled="avatarFiles.length === 0" color="primary" @click="confirmAvatarUpdate">
              <Icon name="lucide:save" />
              {{ $t('profileSettings.save') }}
            </UButton>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
// Page meta
// 导入密码验证函数
import { validatePasswordComplexity } from '@@/shared/utils/validation'
import { formatDate } from '@@/shared/utils/format'


definePageMeta({
  layout: 'profile'
})

const toast = useToast()
const { $api } = useNuxtApp()
const { hydrateProfile } = useAuthStore()

// Card 1: avatar modal
const showAvatarModal = ref(false)

// Profile state
const profile = ref(new UserProfileResponseData())

// Avatar files
const avatarFiles = ref<{ url: string; file: File }[]>([])

const handleAvatarUploadComplete = (result: any) => {
  console.log('头像上传完成:', result)
}

const handleAvatarUploadError = (error: Error) => {
  console.error('头像上传错误:', error)
}

const closeAvatarModal = () => {
  showAvatarModal.value = false
  avatarFiles.value = []
}

const confirmAvatarUpdate = async () => {
  if (avatarFiles.value.length === 0) return

  // 获取上传后的头像URL
  const avatarUrl = avatarFiles.value[0].url

  // 更新用户头像
  await $api.put('/api/user/profile', { avatar: avatarUrl })

  // 更新本地状态
  profile.value.avatar = avatarUrl

  // 更新全局用户状态
  hydrateProfile()

  // 关闭模态框
  closeAvatarModal()

  toast.add({
    title: $t('common.dataUpdated'),
    color: 'success'
  })

}

const editState = reactive({ nickname: '' })
const savingProfile = ref(false)
const resetEdit = () => { editState.nickname = profile.value.nickname || '' }
const saveProfile = async () => {
  if (!editState.nickname?.trim()) {
    toast.add({ title: $t('profileSettings.nicknameRequired'), color: 'error' })
    return
  }
  savingProfile.value = true
  try {
    const data = await $api.put<{ user: any }>('/api/user/profile', { nickname: editState.nickname.trim() })
    profile.value.nickname = editState.nickname.trim()
    toast.add({ title: $t('profileSettings.saved'), color: 'success' })

    // Update global user state to sync with header
    await hydrateProfile()
  } catch (e: any) {
  } finally {
    savingProfile.value = false
  }
}

// Card 3: change password
const changingPassword = ref(false)
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const resetPassword = () => { passwordForm.currentPassword = ''; passwordForm.newPassword = ''; passwordForm.confirmPassword = '' }

// 密码强度计算属性
const passwordValidation = computed(() => {
  return validatePasswordComplexity(passwordForm.newPassword)
})

const hasMinLength = computed(() => {
  return passwordForm.newPassword.length >= 8 && passwordForm.newPassword.length <= 30
})

const hasTwoTypes = computed(() => {
  return passwordValidation.value.isValid
})

const passwordStrengthPercentage = computed(() => {
  let percentage = 0
  if (hasMinLength.value) percentage += 50
  if (hasTwoTypes.value) percentage += 50
  return percentage
})

const passwordStrengthColor = computed(() => {
  const percentage = passwordStrengthPercentage.value
  if (percentage === 0) return 'bg-gray-300'
  if (percentage === 50) return 'bg-yellow-500'
  if (percentage === 100) return 'bg-green-500'
  return 'bg-gray-300'
})

const passwordStrengthText = computed(() => {
  const percentage = passwordStrengthPercentage.value
  if (percentage === 0) return $t('profileSettings.passwordStrength.weak')
  if (percentage === 50) return $t('profileSettings.passwordStrength.fair')
  if (percentage === 100) return $t('profileSettings.passwordStrength.strong')
  return $t('profileSettings.passwordStrength.weak')
})

const passwordStrengthTextColor = computed(() => {
  const percentage = passwordStrengthPercentage.value
  if (percentage === 0) return 'text-gray-500'
  if (percentage === 50) return 'text-yellow-500'
  if (percentage === 100) return 'text-green-500'
  return 'text-gray-500'
})

const changePassword = async () => {
  if (!passwordForm.currentPassword) {
    toast.add({ title: $t('profileSettings.enterCurrentPassword'), color: 'error' })
    return
  }

  // 使用计算属性进行验证
  if (!hasMinLength.value) {
    toast.add({ title: $t('profileSettings.passwordLengthError'), color: 'error' })
    return
  }

  if (!hasTwoTypes.value) {
    const types = passwordValidation.value.types.join('、')
    toast.add({
      title: $t('profileSettings.passwordComplexityError'),
      description: $t('profileSettings.passwordComplexityDescription', { types }),
      color: 'error'
    })
    return
  }

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    toast.add({ title: $t('profileSettings.passwordMismatch'), description: $t('profileSettings.passwordMismatchDescription'), color: 'error' })
    return
  }

  changingPassword.value = true
  try {
    await $api.post('/api/user/password', {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    })
    toast.add({ title: $t('profileSettings.passwordChanged'), color: 'success' })
    resetPassword()
  } finally {
    changingPassword.value = false
  }
}

const loadProfile = async () => {

  const data = await $api.get<{ user: any }>('/api/user/profile')

  profile.value = data as any
  editState.nickname = profile.value.nickname || ''

}

onMounted(async () => {
  await loadProfile()
})
</script>
