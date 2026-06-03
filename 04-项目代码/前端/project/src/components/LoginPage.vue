<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { EyeIcon, EyeSlashIcon, UserIcon, LockClosedIcon, EnvelopeIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import authService from '../services/authService.js'

const router = useRouter()

// 状态管理
const isLogin = ref(true) // true: 登录模式, false: 注册模式
const loading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)

// 头像相关
const avatarFile = ref(null)
const avatarPreview = ref(null)

// 登录表单
const loginForm = reactive({
  username: '',
  password: ''
})

// 注册表单
const registerForm = reactive({
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  avatar: null
})

// 表单验证规则
const validateLoginForm = () => {
  if (!loginForm.username.trim()) {
    ElMessage.error('请输入用户名或邮箱')
    return false
  }
  if (!loginForm.password) {
    ElMessage.error('请输入密码')
    return false
  }
  return true
}

const validateRegisterForm = () => {
  if (!registerForm.username.trim()) {
    ElMessage.error('请输入用户名')
    return false
  }
  if (registerForm.username.length < 3) {
    ElMessage.error('用户名至少3个字符')
    return false
  }
  if (!registerForm.email.trim()) {
    ElMessage.error('请输入邮箱')
    return false
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
    ElMessage.error('请输入有效的邮箱地址')
    return false
  }
  if (!registerForm.password) {
    ElMessage.error('请输入密码')
    return false
  }
  if (registerForm.password.length < 6) {
    ElMessage.error('密码至少6个字符')
    return false
  }
  if (registerForm.password !== registerForm.confirmPassword) {
    ElMessage.error('两次输入的密码不一致')
    return false
  }
  return true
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
      registerForm.avatar = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

// 清除头像
const clearAvatar = () => {
  avatarFile.value = null
  avatarPreview.value = null
  registerForm.avatar = null
}

// 登录处理
const handleLogin = async () => {
  if (!validateLoginForm()) return
  
  loading.value = true
  try {
    const credentials = {
      username: loginForm.username.trim(),
      password: loginForm.password
    }
    
    const result = await authService.login(credentials)
    if (result && result.success) {
      ElMessage.success('登录成功')
      router.push('/')
    } else {
      ElMessage.error(result?.message || '登录失败')
    }
  } catch (error) {
    console.error('登录失败:', error)
    ElMessage.error('登录失败，请重试')
  } finally {
    loading.value = false
  }
}

// 注册处理
const handleRegister = async () => {
  if (!validateRegisterForm()) return
  
  loading.value = true
  try {
    const userData = {
      username: registerForm.username.trim(),
      email: registerForm.email.trim(),
      password: registerForm.password
    }
    
    if (registerForm.avatar) {
      userData.avatar = registerForm.avatar
    }
    
    const result = await authService.register(userData)
    if (result && result.success) {
      ElMessage.success('注册成功，请登录')
      // 切换到登录模式
      isLogin.value = true
      // 清空注册表单
      Object.assign(registerForm, {
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        avatar: null
      })
      Object.assign(loginForm, { username: '', password: '' })
      clearAvatar()
    } else {
      ElMessage.error(result?.message || '注册失败')
    }
  } catch (error) {
    console.error('注册失败:', error)
    ElMessage.error('注册失败，请重试')
  } finally {
    loading.value = false
  }
}

// 切换登录/注册模式
const toggleMode = () => {
  isLogin.value = !isLogin.value
}

// 键盘事件处理
const handleKeyPress = (e) => {
  if (e.key === 'Enter') {
    if (isLogin.value) {
      handleLogin()
    } else {
      handleRegister()
    }
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-indigo-900 flex items-center justify-center px-4 py-8">
    <div class="max-w-md w-full space-y-8">
      <!-- 头部 -->
      <div class="text-center">
        <h2 class="text-3xl font-bold text-gray-900 dark:text-white">
          {{ isLogin ? '欢迎回来' : '创建账户' }}
        </h2>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {{ isLogin ? '登录您的账户' : '注册新账户开始使用' }}
        </p>
      </div>

      <!-- 登录/注册表单 -->
      <div class="bg-white dark:bg-gray-800 shadow-2xl rounded-2xl p-8">
        <!-- 登录表单 -->
        <form v-if="isLogin" @submit.prevent="handleLogin" class="space-y-6">
          <!-- 用户名/邮箱 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              用户名或邮箱
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="loginForm.username"
                type="text"
                placeholder="请输入用户名或邮箱"
                class="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
            </div>
          </div>

          <!-- 密码 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              密码
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="loginForm.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="请输入密码"
                class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute inset-y-0 right-0 pr-3 flex items-center"
                :disabled="loading"
              >
                <EyeIcon v-if="!showPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
          </div>

          <!-- 登录按钮 -->
          <button
            type="submit"
            class="w-full py-3 px-4 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            :disabled="loading"
          >
            <div v-if="loading" class="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
            {{ loading ? '登录中...' : '登录' }}
          </button>
        </form>

        <!-- 注册表单 -->
        <form v-else @submit.prevent="handleRegister" class="space-y-6">
          <!-- 头像上传 -->
          <div class="text-center">
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              头像（可选）
            </label>
            <div class="flex justify-center">
              <div class="relative">
                <div
                  class="w-20 h-20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-full flex items-center justify-center cursor-pointer hover:border-primary-500 transition-colors overflow-hidden"
                  @click="$refs.avatarInput.click()"
                >
                  <img
                    v-if="avatarPreview"
                    :src="avatarPreview"
                    alt="头像预览"
                    class="w-full h-full object-cover"
                  />
                  <PhotoIcon v-else class="w-8 h-8 text-gray-400" />
                </div>
                <button
                  v-if="avatarPreview"
                  type="button"
                  @click="clearAvatar"
                  class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                >
                  ×
                </button>
                <input
                  ref="avatarInput"
                  type="file"
                  accept="image/*"
                  @change="handleAvatarUpload"
                  class="hidden"
                />
              </div>
            </div>
          </div>

          <!-- 用户名 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              用户名 *
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <UserIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="registerForm.username"
                type="text"
                placeholder="请输入用户名"
                class="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
            </div>
          </div>

          <!-- 邮箱 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              邮箱 *
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <EnvelopeIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="registerForm.email"
                type="email"
                placeholder="请输入邮箱"
                class="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
            </div>
          </div>

          <!-- 密码 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              密码 *
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="registerForm.password"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="请输入密码"
                class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
              <button
                type="button"
                @click="showConfirmPassword = !showConfirmPassword"
                class="absolute inset-y-0 right-0 pr-3 flex items-center"
                :disabled="loading"
              >
                <EyeIcon v-if="!showConfirmPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
          </div>

          <!-- 确认密码 -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              确认密码 *
            </label>
            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <LockClosedIcon class="h-5 w-5 text-gray-400" />
              </div>
              <input
                v-model="registerForm.confirmPassword"
                :type="showConfirmPassword ? 'text' : 'password'"
                placeholder="请再次输入密码"
                class="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                @keypress="handleKeyPress"
                :disabled="loading"
              />
              <button
                type="button"
                @click="showConfirmPassword = !showConfirmPassword"
                class="absolute inset-y-0 right-0 pr-3 flex items-center"
                :disabled="loading"
              >
                <EyeIcon v-if="!showConfirmPassword" class="h-5 w-5 text-gray-400 hover:text-gray-600" />
                <EyeSlashIcon v-else class="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
          </div>

          <!-- 注册按钮 -->
          <button
            type="submit"
            class="w-full py-3 px-4 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            :disabled="loading"
          >
            <div v-if="loading" class="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
            {{ loading ? '注册中...' : '注册' }}
          </button>
        </form>

        <!-- 切换模式 -->
        <div class="mt-6 text-center">
          <button
            type="button"
            @click="toggleMode"
            class="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300 font-medium"
            :disabled="loading"
          >
            {{ isLogin ? '还没有账户？点击注册' : '已有账户？点击登录' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background-color: theme('colors.gray.300');
  border-radius: 3px;
}

.dark ::-webkit-scrollbar-thumb {
  background-color: theme('colors.gray.600');
}

/* 输入框聚焦动画 */
input:focus {
  transform: scale(1.02);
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