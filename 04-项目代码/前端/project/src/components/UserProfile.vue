<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { UserIcon, EnvelopeIcon, PhotoIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, ArrowLeftIcon } from '@heroicons/vue/24/outline'
import authService from '../services/authService.js'

const router = useRouter()

// 状态管理
const loading = ref(false)
const updating = ref(false)
const changingPassword = ref(false)
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// 用户信息
const user = ref(null)
const avatarFile = ref(null)
const avatarPreview = ref(null)

// 表单数据
const profileForm = reactive({
  username: '',
  email: '',
  avatar: null
})

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 获取用户信息
const fetchUserProfile = async () => {
  try {
    loading.value = true
    const userProfile = await authService.getUserProfile()
    user.value = userProfile
    
    // 预填充表单
    profileForm.username = userProfile.username
    profileForm.email = userProfile.email
    if (userProfile.avatar) {
      avatarPreview.value = userProfile.avatar
    }
  } catch (error) {
    ElMessage.error(error.message || '获取用户信息失败')
    console.error('获取用户信息失败:', error)
  } finally {
    loading.value = false
  }
}

// 头像处理
const handleAvatarUpload = (event) => {
  const file = event.target.files[0]
  if (file) {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      ElMessage.error('请选择图片文件')
      return
    }
    
    // 检查文件大小（限制为2MB）
    if (file.size > 2 * 1024 * 1024) {
      ElMessage.error('图片大小不能超过2MB')
      return
    }

    avatarFile.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      avatarPreview.value = e.target.result
      profileForm.avatar = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const clearAvatar = () => {
  avatarFile.value = null
  avatarPreview.value = user.value?.avatar || null
  profileForm.avatar = null
}

// 验证个人信息表单
const validateProfileForm = () => {
  if (!profileForm.username.trim()) {
    ElMessage.error('请输入用户名')
    return false
  }
  if (profileForm.username.length < 3) {
    ElMessage.error('用户名至少3个字符')
    return false
  }
  if (!profileForm.email.trim()) {
    ElMessage.error('请输入邮箱')
    return false
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email)) {
    ElMessage.error('请输入有效的邮箱地址')
    return false
  }
  return true
}

// 验证密码表单
const validatePasswordForm = () => {
  if (!passwordForm.currentPassword) {
    ElMessage.error('请输入当前密码')
    return false
  }
  if (!passwordForm.newPassword) {
    ElMessage.error('请输入新密码')
    return false
  }
  if (passwordForm.newPassword.length < 6) {
    ElMessage.error('新密码至少6个字符')
    return false
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    ElMessage.error('两次输入的新密码不一致')
    return false
  }
  if (passwordForm.currentPassword === passwordForm.newPassword) {
    ElMessage.error('新密码不能与当前密码相同')
    return false
  }
  return true
}

// 更新个人信息
const updateProfile = async () => {
  if (!validateProfileForm()) return

  try {
    updating.value = true
    
    const updateData = {
      username: profileForm.username.trim(),
      email: profileForm.email.trim()
    }

    // 如果头像有变化，添加到更新数据中
    if (profileForm.avatar) {
      updateData.avatar = profileForm.avatar
    }

    const updatedUser = await authService.updateProfile(updateData)
    user.value = updatedUser
    
    ElMessage.success('个人信息更新成功')
  } catch (error) {
    ElMessage.error(error.message || '更新个人信息失败')
    console.error('更新个人信息失败:', error)
  } finally {
    updating.value = false
  }
}

// 修改密码
const changePassword = async () => {
  if (!validatePasswordForm()) return

  try {
    changingPassword.value = true
    
    const passwordData = {
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    }

    await authService.changePassword(passwordData)
    
    // 清空表单
    Object.assign(passwordForm, {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
    
    ElMessage.success('密码修改成功')
  } catch (error) {
    ElMessage.error(error.message || '修改密码失败')
    console.error('修改密码失败:', error)
  } finally {
    changingPassword.value = false
  }
}

// 返回
const goBack = () => {
  router.back()
}

// 登出
const handleLogout = () => {
  if (confirm('确定要退出登录吗？')) {
    authService.logout()
  }
}

// 跳转到会员中心
const goToMembership = () => {
  router.push('/membership')
}

// 组件挂载时获取用户信息
onMounted(() => {
  fetchUserProfile()
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
    <div class="max-w-4xl mx-auto px-4 py-8">
      <!-- 头部 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <button
              @click="goBack"
              class="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <ArrowLeftIcon class="h-6 w-6" />
            </button>
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white">个人资料</h2>
          </div>
          <button
            @click="handleLogout"
            class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            退出登录
          </button>
        </div>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>

      <!-- 用户信息 -->
      <div v-else-if="user" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 基本信息 -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">基本信息</h3>
            <button
              @click="goToMembership"
              class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
              会员中心
            </button>
          </div>
          
          <div class="space-y-6">
            <!-- 头像 -->
            <div class="text-center">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                头像
              </label>
              <div class="flex justify-center">
                <div class="relative">
                  <div
                    class="w-24 h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-full flex items-center justify-center cursor-pointer hover:border-primary-500 transition-colors overflow-hidden"
                    @click="$refs.avatarInput.click()"
                  >
                    <img
                      v-if="avatarPreview"
                      :src="avatarPreview"
                      alt="头像"
                      class="w-full h-full object-cover"
                    />
                    <PhotoIcon v-else class="w-8 h-8 text-gray-400" />
                  </div>
                  <button
                    v-if="avatarPreview && avatarPreview !== user.avatar"
                    type="button"
                    @click="clearAvatar"
                    class="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              </div>
              <input
                ref="avatarInput"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleAvatarUpload"
                :disabled="updating"
              />
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-2">
                点击头像更换，支持 JPG、PNG 格式，大小不超过 2MB
              </p>
            </div>

            <!-- 用户名 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                用户名
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserIcon class="h-5 w-5 text-gray-400" />
                </div>
                <input
                  v-model="profileForm.username"
                  type="text"
                  placeholder="请输入用户名"
                  class="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  :disabled="updating"
                />
              </div>
            </div>

            <!-- 邮箱 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                邮箱
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <EnvelopeIcon class="h-5 w-5 text-gray-400" />
                </div>
                <input
                  v-model="profileForm.email"
                  type="email"
                  placeholder="请输入邮箱"
                  class="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  :disabled="updating"
                />
              </div>
            </div>

            <!-- 账户信息 -->
            <div class="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  注册时间
                </label>
                <p class="text-sm text-gray-600 dark:text-gray-400">
                  {{ new Date(user.createdAt).toLocaleDateString('zh-CN') }}
                </p>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  账户状态
                </label>
                <span
                  class="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                  :class="user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'"
                >
                  {{ user.isActive ? '正常' : '已禁用' }}
                </span>
              </div>
            </div>

            <!-- 更新按钮 -->
            <button
              @click="updateProfile"
              class="w-full py-3 px-4 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              :disabled="updating"
            >
              <div v-if="updating" class="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
              {{ updating ? '更新中...' : '更新信息' }}
            </button>
          </div>
        </div>

        <!-- 密码修改 -->
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-6">修改密码</h3>
          
          <div class="space-y-6">
            <!-- 当前密码 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                当前密码
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon class="h-5 w-5 text-gray-400" />
                </div>
                <input
                  v-model="passwordForm.currentPassword"
                  :type="showCurrentPassword ? 'text' : 'password'"
                  placeholder="请输入当前密码"
                  class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  :disabled="changingPassword"
                />
                <button
                  type="button"
                  @click="showCurrentPassword = !showCurrentPassword"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center"
                  :disabled="changingPassword"
                >
                  <EyeIcon v-if="!showCurrentPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </div>

            <!-- 新密码 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                新密码
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon class="h-5 w-5 text-gray-400" />
                </div>
                <input
                  v-model="passwordForm.newPassword"
                  :type="showNewPassword ? 'text' : 'password'"
                  placeholder="请输入新密码（至少6个字符）"
                  class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  :disabled="changingPassword"
                />
                <button
                  type="button"
                  @click="showNewPassword = !showNewPassword"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center"
                  :disabled="changingPassword"
                >
                  <EyeIcon v-if="!showNewPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </div>

            <!-- 确认新密码 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                确认新密码
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <LockClosedIcon class="h-5 w-5 text-gray-400" />
                </div>
                <input
                  v-model="passwordForm.confirmPassword"
                  :type="showConfirmPassword ? 'text' : 'password'"
                  placeholder="请再次输入新密码"
                  class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  :disabled="changingPassword"
                />
                <button
                  type="button"
                  @click="showConfirmPassword = !showConfirmPassword"
                  class="absolute inset-y-0 right-0 pr-3 flex items-center"
                  :disabled="changingPassword"
                >
                  <EyeIcon v-if="!showConfirmPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </div>

            <!-- 密码提示 -->
            <div class="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
              <h4 class="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">密码安全建议</h4>
              <ul class="text-xs text-blue-600 dark:text-blue-300 space-y-1">
                <li>• 密码长度至少6个字符</li>
                <li>• 建议包含大小写字母、数字和特殊字符</li>
                <li>• 不要使用常见的密码或个人信息</li>
                <li>• 定期更换密码以确保账户安全</li>
              </ul>
            </div>

            <!-- 修改密码按钮 -->
            <button
              @click="changePassword"
              class="w-full py-3 px-4 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              :disabled="changingPassword"
            >
              <div v-if="changingPassword" class="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
              {{ changingPassword ? '修改中...' : '修改密码' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 输入框聚焦动画 */
input:focus {
  transform: scale(1.01);
  transition: transform 0.1s ease-in-out;
}

/* 按钮悬停效果 */
button:not(:disabled):hover {
  transform: translateY(-1px);
  transition: transform 0.1s ease-in-out;
}

button:not(:disabled):active {
  transform: translateY(0);
}
</style> 