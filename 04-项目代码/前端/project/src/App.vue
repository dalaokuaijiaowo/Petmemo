<script setup>
import { useDark, useToggle, onClickOutside } from '@vueuse/core'
import { SunIcon, MoonIcon, UserIcon } from '@heroicons/vue/24/outline'
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import reminderService from './services/reminderService.js'
import authService from './services/authService.js'
import membershipService from './services/membershipService.js'
import Pet from './components/Pet.vue'
import PetSelector from './components/PetSelector.vue'
import { PETS, PET_IMAGES, PET_NAMES } from './constants/pets.js'
import CheckInModal from './components/CheckInModal.vue'
import PointReward from './components/PointReward.vue'
import LevelUpNotification from './components/LevelUpNotification.vue'
import MeditationModal from './components/MeditationModal.vue'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'


const router = useRouter()
const route = useRoute()

const isDark = useDark()
const toggleDark = useToggle(isDark)

// 用户状态
const user = ref(null)
const showUserMenu = ref(false)
const isLoggedIn = ref(false) // 改为响应式ref
const userMenuRef = ref(null) // 用户菜单的引用

// 萌宠控制状态
const isAutoMoving = ref(true) // 是否自动移动
const isAnimating = ref(true) // 是否播放动画
const isTimeVisible = ref(true) // 是否显示时间

// 会员相关状态
const showCheckInModal = ref(false)
const showPointReward = ref(false)
const showLevelUpNotification = ref(false)
const pointRewardData = ref({ taskName: '', points: 0 })
const levelUpData = ref({})

// 冥想相关状态
const showMeditationModal = ref(false)

// 宠物选择相关状态
const showPetSelection = ref(false)

// 宠物相关状态
const selectedPetId = ref(localStorage.getItem('selectedPet') || 'mushroom')

// 统一的宠物列表
const availablePets = ref(PETS)

// 宠物相关计算属性
const currentPetImage = computed(() => PET_IMAGES[selectedPetId.value] || PET_IMAGES.mushroom)

const currentPetName = computed(() => PET_NAMES[selectedPetId.value] || PET_NAMES.mushroom)

const currentPetRole = computed(() => {
  const petRoles = {
    rabbit: '你是一位可爱的小兔子，温柔活泼，喜欢胡萝卜，会用温暖的话语鼓励主人。',
    mushroom: '你是一位可爱的小蘑菇，温和友善，喜欢安静的环境，会用温柔的话语陪伴主人。',
    sun: '你是一位温暖的小太阳，充满正能量，喜欢阳光明媚的日子，会用积极的话语激励主人。',
    dog: '你是一位忠诚的小狗，活泼可爱，喜欢玩耍，会用热情的话语陪伴主人。',
    paimon: '你是一位可爱的派蒙，聪明机智，喜欢冒险，会用有趣的话语陪伴旅行者。',
    moon: '你是一位温柔的小月亮，宁静优雅，喜欢夜晚，会用温柔的话语安抚主人。',
    chicken: '你是一位可爱的小鸡，活泼可爱，喜欢啄食，会用温暖的话语鼓励主人。'
  }
  return petRoles[selectedPetId.value] || petRoles.mushroom
})



// 点击外部关闭菜单
onClickOutside(userMenuRef, () => {
  showUserMenu.value = false
})



// 计算属性
const showNavigation = computed(() => isLoggedIn.value && route.path !== '/login')

// 获取用户信息
const loadUserInfo = () => {
  // 检查登录状态
  isLoggedIn.value = authService.isAuthenticated()
  if (isLoggedIn.value) {
    user.value = authService.getUser()
  } else {
    user.value = null
  }
}

// 跳转到个人资料
const goToProfile = async () => {
  console.log('goToProfile 被调用')
  try {
    // 检查认证状态
    const token = authService.getToken()
    const user = authService.getUser()
    console.log('认证状态:', {
      isAuthenticated: authService.isAuthenticated(),
      hasToken: !!token,
      hasUser: !!user,
      token,
      user
    })

    showUserMenu.value = false
    console.log('准备导航到个人资料页面')
    await router.push('/profile')
    console.log('导航完成')
  } catch (error) {
    console.error('导航到个人资料页面失败:', error)
    ElMessage.error('导航失败，请重试')
  }
}

// 跳转到会员中心
const goToMembership = async () => {
  console.log('goToMembership 被调用')
  try {
    // 检查认证状态
    const token = authService.getToken()
    const user = authService.getUser()
    console.log('认证状态:', {
      isAuthenticated: authService.isAuthenticated(),
      hasToken: !!token,
      hasUser: !!user,
      token,
      user
    })

    showUserMenu.value = false
    console.log('准备导航到会员中心页面')
    await router.push('/membership')
    console.log('导航完成')
  } catch (error) {
    console.error('导航到会员中心页面失败:', error)
    ElMessage.error('导航失败，请重试')
  }
}

// 获取升级奖励积分
const getUpgradeBonus = (level) => {
  switch (level) {
    case 2: return 100  // 升级到白银
    case 3: return 300  // 升级到黄金
    case 4: return 500  // 升级到铂金
    default: return 0
  }
}

// 显示冥想弹窗
const showMeditation = () => {
  showMeditationModal.value = true
}

// 宠物选择相关方法
const openPetSelection = () => {
  showPetSelection.value = true
}

const closePetSelection = () => {
  showPetSelection.value = false
}

const selectPet = async (pet) => {
  selectedPetId.value = pet.id
  showPetSelection.value = false
  
  // 保存选择到本地存储
  localStorage.setItem('selectedPet', pet.id)
  
  // 触发浮动宠物图标更新
  window.dispatchEvent(new CustomEvent('petChanged', { 
    detail: { petId: pet.id } 
  }))
  
  ElMessage.success(`已选择${pet.name}作为聊天伙伴`)
}

// 显示签到弹窗
const showCheckIn = () => {
  showCheckInModal.value = true
}

// 显示积分奖励弹窗
const showPointRewardModal = (taskName, points) => {
  pointRewardData.value = { taskName, points }
  showPointReward.value = true
}

// 处理签到成功
const handleCheckInSuccess = (result) => {
  ElMessage.success(`签到成功！获得 ${result.earned} 积分`)
}

// 登出
const handleLogout = async () => {
  console.log('handleLogout 被调用')
  try {
    // 关闭菜单
    showUserMenu.value = false
    console.log('准备显示确认对话框')
    
    try {
      await ElMessageBox.confirm(
        '确定要退出登录吗？',
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      
      console.log('用户确认退出登录')
      // 显示加载状态
      const loadingInstance = ElLoading.service({
        lock: true,
        text: '正在退出登录...',
        background: 'rgba(0, 0, 0, 0.1)'
      })
      
      try {
        // 尝试调用 logout（如果有接口就请求，没有就只做本地清理）
        try {
        await authService.logout()
        } catch (e) {
          // 忽略接口不存在的错误
          console.warn('logout接口失败，已忽略：', e)
        }
        // 本地状态清理
        isLoggedIn.value = false
        user.value = null
        ElMessage.success('已成功退出登录')
        window.location.href = '/login'
      } finally {
        loadingInstance.close()
      }
    } catch (e) {
      if (e !== 'cancel') {
        console.error('登出失败:', e)
        ElMessage.error('退出登录失败，请重试')
      }
    }
  } catch (error) {
    console.error('登出失败:', error)
    ElMessage.error('退出登录失败，请重试')
  }
}

// 监听点击事件，用于调试
const handleClick = (event) => {
  console.log('点击事件:', event.target)
}

// 切换用户菜单
const toggleUserMenu = (event) => {
  console.log('toggleUserMenu 被调用')
  event.stopPropagation()
  showUserMenu.value = !showUserMenu.value
  console.log('用户菜单状态:', showUserMenu.value)
}

// 切换自动移动
const toggleAutoMove = () => {
  isAutoMoving.value = !isAutoMoving.value
  window.dispatchEvent(new CustomEvent('toggleAutoMove', { detail: { isAutoMoving: isAutoMoving.value } }))
  ElMessage.success(isAutoMoving.value ? '已开启自动移动' : '已停止自动移动')
}

// 切换动画
const toggleAnimation = () => {
  isAnimating.value = !isAnimating.value
  window.dispatchEvent(new CustomEvent('toggleAnimation', { detail: { isAnimating: isAnimating.value } }))
  ElMessage.success(isAnimating.value ? '已开启动画' : '已停止动画')
}

// 切换时间显示
const toggleTimeDisplay = () => {
  isTimeVisible.value = !isTimeVisible.value
  window.dispatchEvent(new CustomEvent('toggleTimeDisplay', { detail: { isTimeVisible: isTimeVisible.value } }))
  ElMessage.success(isTimeVisible.value ? '已显示时间' : '已隐藏时间')
}

// 监听路由变化
watch(() => route.path, (newPath) => {
  console.log('路由变化:', newPath)
  loadUserInfo()
})

// 启动提醒服务
onMounted(() => {
  // 加载用户信息
  loadUserInfo()
  

  
  // 监听路由变化，更新登录状态
  watch(() => route.path, () => {
    loadUserInfo()
  }, { immediate: true })
  
  // 监听存储变化，更新登录状态
  const handleStorageChange = () => {
    loadUserInfo()
  }
  window.addEventListener('storage', handleStorageChange)
  
  // 监听会员升级事件
  const handleMembershipLevelUp = (event) => {
    levelUpData.value = event.detail.newLevel
    showLevelUpNotification.value = true
    
    // 给予升级奖励积分
    const bonus = getUpgradeBonus(event.detail.newLevel.level)
    if (bonus > 0) {
      membershipService.addPoints(bonus, `升级到${event.detail.newLevel.name}奖励`)
    }
  }
  window.addEventListener('membershipLevelUp', handleMembershipLevelUp)
  
  // 监听宠物变更事件
  const handlePetChange = (event) => {
    const { petId } = event.detail
    selectedPetId.value = petId
  }
  window.addEventListener('petChanged', handlePetChange)
  
  // 监听登录状态变化，启动或停止提醒服务
  watch(isLoggedIn, (newValue) => {
    if (newValue) {
      // 用户已登录，启动提醒服务
      // 添加提醒回调
      reminderService.addCallback((reminderData) => {
        // 发送提醒到聊天界面
        reminderService.sendReminderToChat(reminderData)
        
        // 可选：显示浏览器通知
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('待办提醒', {
            body: reminderService.generateReminderMessage(reminderData.todo, reminderData.type),
            icon: '/favicon.ico'
          })
        }
      })
      
      // 启动服务
      console.log('🚀 启动提醒服务...')
      reminderService.start()
      console.log('✅ 提醒服务已启动')
      
      // 监听提醒状态更新事件
      window.addEventListener('reminderStatusUpdated', handleReminderStatusUpdate)
      
      // 请求通知权限
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission()
      }
    } else {
      // 用户未登录，停止提醒服务
      reminderService.stop()
    }
  }, { immediate: true })
  
  // 清理函数
  onUnmounted(() => {
    window.removeEventListener('storage', handleStorageChange)
    window.removeEventListener('membershipLevelUp', handleMembershipLevelUp)
    window.removeEventListener('petChanged', handlePetChange)
    window.removeEventListener('reminderStatusUpdated', handleReminderStatusUpdate)
  })
})

// 处理提醒状态更新事件
const handleReminderStatusUpdate = (event) => {
  const { todoId, reminderType, timestamp } = event.detail
  console.log('App收到提醒状态更新:', { todoId, reminderType, timestamp })
  
  // 触发全局事件，通知所有相关组件刷新
  window.dispatchEvent(new CustomEvent('refreshTodoList', { 
    detail: { 
      todoId, 
      reminderType, 
      timestamp 
    } 
  }))
}

// 组件卸载时停止服务
onUnmounted(() => {
  reminderService.stop()
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
    <!-- 导航栏 - 只有在已登录且不在登录页时显示 -->
    <nav v-if="showNavigation" class="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-14 sm:h-16">
          <!-- 左侧 - 应用标题和导航 -->
          <div class="flex items-center">
            <div class="flex-shrink-0">
              <h1 class="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">PetMemo</h1>
            </div>
            <!-- 桌面端导航 -->
            <div class="hidden sm:ml-6 sm:flex sm:space-x-8">
              <router-link
                to="/"
                class="inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                :class="[
                  $route.path === '/'
                    ? 'border-primary-500 text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-white'
                ]"
              >
                待办事项
              </router-link>
              <router-link
                to="/chat"
                class="inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                :class="[
                  $route.path === '/chat'
                    ? 'border-primary-500 text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-white'
                ]"
              >
                宠物聊天
              </router-link>
              <router-link
                to="/profile"
                class="inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                :class="[
                  $route.path === '/profile'
                    ? 'border-primary-500 text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-white'
                ]"
              >
                我的
              </router-link>
              <router-link
                to="/help"
                class="inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                :class="[
                  $route.path === '/help'
                    ? 'border-primary-500 text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-white'
                ]"
              >
                帮助
              </router-link>
              <router-link
                to="/membership"
                class="inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium"
                :class="[
                  $route.path === '/membership'
                    ? 'border-primary-500 text-gray-900 dark:text-white'
                    : 'border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-white'
                ]"
              >
                会员
              </router-link>
              
            </div>
          </div>

          <!-- 右侧 - 操作按钮 -->
          <div class="flex items-center space-x-2 sm:space-x-4">

            <!-- 陪伴冥想按钮 -->
            <button
              @click="showMeditation"
              class="p-2 sm:p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white focus:outline-none touch-manipulation"
              title="陪伴冥想"
            >
              <svg class="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </button>

            <!-- 宠物选择按钮 -->
            <button
              @click="openPetSelection"
              class="p-2 sm:p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white focus:outline-none touch-manipulation"
              title="选择宠物"
            >
              <svg class="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>

            <!-- 签到按钮 -->
            <button
              @click="showCheckIn"
              class="p-2 sm:p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white focus:outline-none touch-manipulation"
              title="每日签到"
            >
              <svg class="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            <!-- 主题切换按钮 -->
            <button
              @click="toggleDark()"
              class="p-2 sm:p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white focus:outline-none touch-manipulation"
            >
              <SunIcon v-if="isDark" class="h-5 w-5 sm:h-6 sm:w-6" />
              <MoonIcon v-else class="h-5 w-5 sm:h-6 sm:w-6" />
            </button>

            <!-- 用户菜单 -->
            <div class="relative">
              <!-- 头像按钮始终保留在原地 -->
              <button
                @click="toggleUserMenu"
                class="flex items-center space-x-2 p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white focus:outline-none touch-manipulation"
              >
                <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-500 flex items-center justify-center overflow-hidden">
                  <img
                    v-if="user?.avatar"
                    :src="user.avatar"
                    :alt="user.username"
                    class="w-full h-full object-cover"
                  />
                  <UserIcon v-else class="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <span class="hidden sm:block font-medium text-sm">{{ user?.username || '用户' }}</span>
              </button>
              <!-- 下拉菜单和遮罩层 teleport 到 body -->
                <div v-if="showUserMenu">
                  <!-- 遮罩层 -->
                  <div
                    class="fixed inset-0 z-40"
                    @click="showUserMenu = false"
                  ></div>
                <!-- 下拉菜单 -->
                  <div
                    ref="userMenuRef"
                  class="w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50 absolute right-0 mt-2"
                  >
                    <div class="py-1">
                      <div class="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                        <p class="text-sm font-medium text-gray-900 dark:text-white">{{ user?.username }}</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">{{ user?.email }}</p>
                      </div>
                      <button
                        type="button"
                        @click.stop="goToProfile"
                        class="flex items-center w-full px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 touch-manipulation"
                      >
                        <UserIcon class="mr-3 h-4 w-4" />
                        个人资料
                      </button>
                      <button
                        type="button"
                        @click.stop="goToMembership"
                        class="flex items-center w-full px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 touch-manipulation"
                      >
                        <svg class="mr-3 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                        </svg>
                        会员中心
                      </button>
                      <button
                        type="button"
                        @click.stop="handleLogout"
                        class="flex items-center w-full px-4 py-3 text-sm text-red-700 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 touch-manipulation"
                      >
                        <svg class="mr-3 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        退出登录
                      </button>
                    </div>
                  </div>
                </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 移动端底部导航 -->
      <div class="sm:hidden border-t border-gray-200 dark:border-gray-700">
        <div class="flex">
          <router-link
            to="/"
            class="flex-1 flex flex-col items-center py-2 px-1 text-xs font-medium"
            :class="[
              $route.path === '/'
                ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            ]"
          >
            <svg class="h-5 w-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            待办事项
          </router-link>
          <router-link
            to="/chat"
            class="flex-1 flex flex-col items-center py-2 px-1 text-xs font-medium"
            :class="[
              $route.path === '/chat'
                ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            ]"
          >
            <svg class="h-5 w-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            宠物对话
          </router-link>
          <router-link
            to="/help"
            class="flex-1 flex flex-col items-center py-2 px-1 text-xs font-medium"
            :class="[
              $route.path === '/help'
                ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            ]"
          >
            <svg class="h-5 w-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            帮助
          </router-link>
          <router-link
            to="/membership"
            class="flex-1 flex flex-col items-center py-2 px-1 text-xs font-medium"
            :class="[
              $route.path === '/membership'
                ? 'text-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            ]"
          >
            <svg class="h-5 w-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
            会员
          </router-link>
        </div>
      </div>
    </nav>

    <!-- 主内容区 -->
    <main :class="[showNavigation ? 'max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8' : '']">
      <router-view></router-view>
    </main>

    <!-- 萌宠组件 -->
    <Pet />

    <!-- 会员相关组件 -->
    <CheckInModal 
      :visible="showCheckInModal" 
      @close="showCheckInModal = false"
      @checkin-success="handleCheckInSuccess"
    />
    
    <PointReward 
      :visible="showPointReward" 
      :task-name="pointRewardData.taskName"
      :points="pointRewardData.points"
      @close="showPointReward = false"
    />
    
    <LevelUpNotification 
      :visible="showLevelUpNotification" 
      :new-level="levelUpData"
      @close="showLevelUpNotification = false"
    />
    
    <MeditationModal 
      :show="showMeditationModal" 
      :current-pet-image="currentPetImage"
      :current-pet-name="currentPetName"
      :current-pet-role="currentPetRole"
      @close="showMeditationModal = false"
    />

    <!-- 统一宠物选择组件 -->
    <PetSelector
      v-model="showPetSelection"
      title="选择你的萌宠"
      @select="selectPet"
    />
  </div>
</template>

<style>
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
