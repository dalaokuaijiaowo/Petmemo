<script setup>
import { ref, computed, onMounted, nextTick, onUnmounted } from 'vue'
import { PaperAirplaneIcon, PhotoIcon, TrashIcon, CogIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { useDark } from '@vueuse/core'
import { API_BASE_URL } from '../services/config.js'
import authService from '../services/authService.js'
import { ElMessage } from 'element-plus'
import MeditationModal from './MeditationModal.vue'
import PetSelector from './PetSelector.vue'
import { PETS } from '@/constants/pets.js'

const isDark = useDark()

// 状态管理
const messages = ref([])
const newMessage = ref('')
const imageFile = ref(null)
const imagePreview = ref(null)
const loading = ref(false)
const error = ref(null)
const page = ref(1)
const hasMore = ref(true)
const loadingMore = ref(false)
const chatType = ref('chat') // 'chat' 或 'image'
const isTyping = ref(false) // AI正在回复的状态

// 角色设置相关
const showRoleSettings = ref(false)
const showPetSelection = ref(false)
const roleDescription = ref('你是一位宠物小鸡助理，你温柔可爱，做事严谨；接下来请用的宠物小鸡助理的口吻和用户对话，严格按照用户提供的日程信息提醒用户并对用户进行鼓励。')
const tempRoleDescription = ref('')

// 冥想相关状态
const showMeditationModal = ref(false)

// 宠物选择相关
const availablePets = ref(PETS)

const currentPet = ref(availablePets.value.find(p => p.id === 'mushroom') || availablePets.value[0])

// 预设角色
const presetRoles = ref([
  {
    name: '宠物小鸡助理',
    description: '你是一位宠物小鸡助理，你温柔可爱，做事严谨；接下来请用的宠物小鸡助理的口吻和用户对话，严格按照用户提供的日程信息提醒用户并对用户进行鼓励。'
  },
  {
    name: '通用助手',
    description: ''
  }
])

// 图片上传相关
const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (file) {
    imageFile.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      imagePreview.value = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const clearImage = () => {
  imageFile.value = null
  imagePreview.value = null
}

// 角色设置相关函数
const openRoleSettings = () => {
  tempRoleDescription.value = roleDescription.value
  showRoleSettings.value = true
}

const closeRoleSettings = () => {
  showRoleSettings.value = false
  tempRoleDescription.value = ''
}

const saveRoleSettings = () => {
  roleDescription.value = tempRoleDescription.value
  showRoleSettings.value = false
  // 角色变更后清空聊天记录
  if (messages.value.length > 0) {
    if (confirm('更换角色后将清空当前聊天记录，是否继续？')) {
      messages.value = []
    }
  }
}

// 冥想相关函数
const openMeditation = () => {
  showMeditationModal.value = true
}

const closeMeditationModal = () => {
  showMeditationModal.value = false
}

// 格式化时间显示
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const selectPresetRole = (role) => {
  tempRoleDescription.value = role.description
}

// 宠物选择相关函数
const openPetSelection = () => {
  showPetSelection.value = true
}

const closePetSelection = () => {
  showPetSelection.value = false
}

const selectPet = async (pet) => {
  currentPet.value = pet
  roleDescription.value = pet.description
  showPetSelection.value = false
  
  // 保存选择到本地存储
  localStorage.setItem('selectedPet', pet.id)
  
  // 宠物变更后清空聊天记录
  if (messages.value.length > 0) {
    if (confirm('更换宠物后将清空当前聊天记录，是否继续？')) {
      try {
        // 显示加载状态
        loading.value = true
        
        // 调用后端API删除聊天记录
        const response = await authService.authenticatedFetch(
          `${API_BASE_URL}/spark/history${chatType.value ? `?type=${chatType.value}` : ''}`,
          { method: 'DELETE' }
        )

        if (!response.ok) {
          throw new Error('清空历史记录失败')
        }

        const data = await response.json()
        if (data.success) {
          messages.value = []
          page.value = 1
          hasMore.value = true
          ElMessage.success('聊天记录已清空')
        } else {
          throw new Error(data.message || '清空历史记录失败')
        }
      } catch (error) {
        console.error('清空聊天记录失败:', error)
        ElMessage.error('清空聊天记录失败，但宠物已更换')
        // 即使API调用失败，也清空本地消息
        messages.value = []
      } finally {
        loading.value = false
      }
    }
  }
  
  // 触发浮动宠物图标更新
  window.dispatchEvent(new CustomEvent('petChanged', { 
    detail: { petId: pet.id } 
  }))
  
  ElMessage.success(`已选择${pet.name}作为聊天伙伴`)
}

// 构建消息文本（包含角色设置）- 只用于新消息
const buildMessageText = (userMessage) => {
  // 如果有角色描述，将其作为系统提示包含在消息开头
  if (roleDescription.value.trim()) {
    return `${roleDescription.value.trim()}\n\n${userMessage}`
  }
  return userMessage
}

// 从消息中提取用户原始内容（去除角色描述）
const extractUserContent = (fullMessage) => {
  if (!roleDescription.value.trim()) {
    return fullMessage
  }
  
  // 如果消息以角色描述开头，则提取角色描述后的内容
  const roleDesc = roleDescription.value.trim()
  if (fullMessage.startsWith(roleDesc)) {
    // 移除角色描述和换行符，获取用户的原始问题
    const userContent = fullMessage.substring(roleDesc.length).replace(/^\s*\n\s*/, '')
    return userContent || fullMessage
  }
  
  // 如果不是以当前角色描述开头，可能是历史消息包含了不同的角色描述
  // 尝试找到可能的角色描述分隔符（通常是两个换行符）
  const lines = fullMessage.split('\n')
  if (lines.length >= 3) {
    // 查找可能的用户问题部分（通常在角色描述后的空行之后）
    for (let i = 0; i < lines.length - 1; i++) {
      if (lines[i].trim() === '' && lines[i + 1].trim() !== '') {
        // 找到空行后的第一个非空行，可能是用户问题的开始
        return lines.slice(i + 1).join('\n').trim()
      }
    }
  }
  
  return fullMessage
}

// 发送消息（支持指定内容）
const sendMessageWithContent = async (content, image = null) => {
  if (!content.trim() && !image) return

  const userMessage = {
    type: 'user',
    content: content.trim(),
    image: image,
    timestamp: new Date().toISOString()
  }

  // 立即添加用户消息到聊天记录末尾
  messages.value.push(userMessage)
  
  // 显示AI正在输入状态
  isTyping.value = true
  await nextTick()
  scrollToBottom()

  try {
    loading.value = true
    error.value = null

    const messagePayload = buildMessageText(content)

    // 构建完整的请求格式
    const requestBody = {
      question: messagePayload
    }

    let response
    if (image) {
      // 发送图片识别请求
      response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/image`, {
        method: 'POST',
        body: JSON.stringify({
          image: image.split(',')[1], // 移除 base64 前缀
          question: messagePayload
        })
      })
    } else {
      // 发送普通聊天请求
      response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/chat`, {
        method: 'POST',
        body: JSON.stringify(requestBody)
      })
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || `发送消息失败: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    
    if (data.success) {
      // 添加AI回复到聊天记录末尾
      const aiMessage = {
        type: 'ai',
        content: data.data.answer,
        timestamp: new Date().toISOString()
      }
      messages.value.push(aiMessage)
      
      await nextTick()
      scrollToBottom()
    } else {
      throw new Error(data.message || '发送消息失败')
    }
  } catch (err) {
    error.value = err.message
    console.error('发送消息失败:', err)
    
    // 添加错误消息
    const errorMessage = {
      type: 'error',
      content: `发送失败：${err.message}`,
      timestamp: new Date().toISOString()
    }
    messages.value.push(errorMessage)
    
    await nextTick()
    scrollToBottom()
  } finally {
    loading.value = false
    isTyping.value = false
  }
}

// 发送消息
const sendMessage = async () => {
  if (!newMessage.value.trim() && !imageFile.value) return

  const messageText = newMessage.value.trim()
  const currentImagePreview = imagePreview.value

  // 清空输入
  newMessage.value = ''
  clearImage()

  await sendMessageWithContent(messageText, currentImagePreview)
}

// 加载历史记录
const loadHistory = async (reset = false) => {
  if (reset) {
    page.value = 1
    messages.value = []
    hasMore.value = true
  }

  try {
    loadingMore.value = true
    error.value = null
    const response = await authService.authenticatedFetch(
      `${API_BASE_URL}/spark/history?type=${chatType.value}&limit=20&skip=${(page.value - 1) * 20}`
    )

    if (!response.ok) {
      throw new Error('加载历史记录失败')
    }

    const data = await response.json()
    if (data.success) {
      // 转换历史记录格式 - 过滤掉角色描述，只显示用户的原始问题
      let historyMessages = data.data.chats.map(chat => [
        {
          type: 'user',
          content: extractUserContent(chat.question), // 提取用户的原始问题内容
          image: chat.image,
          timestamp: chat.createdAt
        },
        {
          type: 'ai',
          content: chat.answer, // 使用原始回答内容
          timestamp: chat.createdAt
        }
      ]).flat()

      // 确保历史记录按时间正序排列（最早的在前，最新的在后）
      historyMessages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))

      if (reset) {
        messages.value = historyMessages
      } else {
        // 将历史记录添加到开头，但保持整体时间顺序
        messages.value = [...historyMessages, ...messages.value]
        // 重新排序整个消息列表以确保正确的时间顺序
        messages.value.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      }
      hasMore.value = data.data.hasMore
      page.value++
    }
  } catch (err) {
    error.value = err.message
    console.error('加载历史记录失败:', err)
  } finally {
    loadingMore.value = false
  }
}

// 清空历史记录
const clearHistory = async () => {
  if (!confirm('确定要清空所有聊天记录吗？')) return

  try {
    loading.value = true
    error.value = null
    const response = await authService.authenticatedFetch(
      `${API_BASE_URL}/spark/history${chatType.value ? `?type=${chatType.value}` : ''}`,
      { method: 'DELETE' }
    )

    if (!response.ok) {
      throw new Error('清空历史记录失败')
    }

    const data = await response.json()
    if (data.success) {
      messages.value = []
      page.value = 1
      hasMore.value = true
    }
  } catch (err) {
    error.value = err.message
    console.error('清空历史记录失败:', err)
  } finally {
    loading.value = false
  }
}

// 切换聊天类型
const switchChatType = (type) => {
  chatType.value = type
  loadHistory(true)
}

// 滚动到底部
const scrollToBottom = () => {
  const container = document.querySelector('.messages-container')
  if (container) {
    setTimeout(() => {
    container.scrollTop = container.scrollHeight
    }, 100)
  }
}

// 获取提醒类型文本
const getReminderTypeText = (type) => {
  switch (type) {
    case 'reminder':
      return '提醒'
    case 'deadline':
      return '到期'
    case 'overdue':
      return '超时'
    case 'morning':
      return '早安'
    case 'evening':
      return '晚间'
    default:
      return '提醒'
  }
}

// 获取优先级文本
const getPriorityText = (priority) => {
  switch (priority) {
    case 'high':
      return '高优先级'
    case 'medium':
      return '中优先级'
    case 'low':
      return '低优先级'
    default:
      return '普通'
  }
}

// 监听滚动加载更多
const handleScroll = (e) => {
  const container = e.target
  if (container.scrollTop === 0 && hasMore.value && !loadingMore.value) {
    const oldScrollHeight = container.scrollHeight
    loadHistory().then(() => {
      // 保持滚动位置
      nextTick(() => {
        container.scrollTop = container.scrollHeight - oldScrollHeight
      })
    })
  }
}

// 获取用户头像
const userAvatar = ref(null)

// 获取用户信息
const fetchUserInfo = async () => {
  try {
    const userProfile = await authService.getUserProfile()
    if (userProfile && userProfile.avatar) {
      userAvatar.value = userProfile.avatar
    } else {
      // 如果没有头像，使用默认头像
      userAvatar.value = null
    }
  } catch (error) {
    console.error('获取用户头像失败:', error)
    userAvatar.value = null
  }
}

// 组件挂载时加载历史记录
onMounted(() => {
  loadHistory()
  fetchUserInfo() // 获取用户头像
  // 自动滚动到最新消息
  nextTick(() => {
    scrollToBottom()
  })
  
  // 加载保存的宠物选择
  const savedPetId = localStorage.getItem('selectedPet')
  if (savedPetId) {
    const savedPet = availablePets.value.find(p => p.id === savedPetId)
    if (savedPet) {
      currentPet.value = savedPet
      roleDescription.value = savedPet.description
    }
  }
  
  // 监听提醒事件
  const handleReminderSent = (event) => {
    const { aiResponse, reminderType, todo } = event.detail
    
    console.log('收到提醒事件:', { aiResponse, reminderType, todo })
    
    // 添加AI回复消息，包含提醒类型标识
    const aiMessage = {
      type: 'ai',
      content: aiResponse,
      timestamp: new Date().toISOString(),
      isReminder: true,
      reminderType: reminderType,
      todo: todo
    }
    
    // 添加到消息列表
    messages.value.push(aiMessage)
    
    console.log('已添加提醒消息到聊天列表')
    
    // 滚动到底部
    nextTick(() => {
      scrollToBottom()
    })
    
    // 可选：显示浏览器通知
    if ('Notification' in window && Notification.permission === 'granted') {
      const taskTitle = todo.value || todo.title || '任务'
      let notificationTitle = '任务提醒'
      
      switch (reminderType) {
        case 'reminder':
          notificationTitle = '📝 任务提醒'
          break
        case 'deadline':
          notificationTitle = '⏰ 即将到期'
          break
        case 'overdue':
          notificationTitle = '🚨 任务超时'
          break
        case 'morning':
          notificationTitle = '🌅 早安提醒'
          break
        case 'evening':
          notificationTitle = '🌙 晚间提醒'
          break
      }
      
      new Notification(notificationTitle, {
        body: `${taskTitle}\n${aiResponse}`,
        icon: '/favicon.ico',
        tag: `reminder-${todo.id || todo._id}`,
        requireInteraction: reminderType === 'overdue' // 超时提醒需要用户交互
      })
    }
  }
  
  // 添加事件监听器
  window.addEventListener('reminderSent', handleReminderSent)
  
  // 组件卸载时移除事件监听器
  onUnmounted(() => {
    window.removeEventListener('reminderSent', handleReminderSent)
  })
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
    <div class="max-w-4xl mx-auto px-4 py-8">
      <!-- Header -->
      <header class="flex justify-between items-center mb-8">
        <div class="flex items-center gap-4">
          <div>
            <h1 class="text-4xl font-bold text-gray-900 dark:text-white">宠物聊天</h1>
            <p v-if="currentPet" class="text-sm text-primary-600 dark:text-primary-400 mt-1">
              当前伙伴：{{ currentPet.name }}
            </p>
          </div>
          <img 
            v-if="currentPet" 
            :src="currentPet.image" 
            :alt="currentPet.name" 
            class="w-12 h-12 object-contain rounded-full border-2 border-primary-500"
          >
        </div>
        <div class="flex gap-4">
          <button
            @click="openMeditation"
            class="px-4 py-2 rounded-lg bg-purple-500 text-white hover:bg-purple-600 transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            陪伴冥想
          </button>
          <button
            @click="openPetSelection"
            class="px-4 py-2 rounded-lg bg-green-500 text-white hover:bg-green-600 transition-colors flex items-center gap-2"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            选择宠物
          </button>
          <button
            @click="clearHistory"
            class="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors flex items-center gap-2"
            :disabled="loading"
          >
            <TrashIcon class="w-5 h-5" />
            清空记录
          </button>
        </div>
      </header>

      <!-- Role Settings Modal -->
      <div v-if="showRoleSettings" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
          <div class="flex justify-between items-center mb-6">
            <h2 class="text-2xl font-bold text-gray-900 dark:text-white">AI角色设置</h2>
            <button
              @click="closeRoleSettings"
              class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <XMarkIcon class="w-6 h-6" />
            </button>
          </div>

          <!-- Preset Roles -->
          <div class="mb-6">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-3">预设角色</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                v-for="role in presetRoles"
                :key="role.name"
                @click="selectPresetRole(role)"
                :class="[
                  'p-3 text-left rounded-lg border transition-colors',
                  tempRoleDescription === role.description
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-600'
                ]"
              >
                <div class="font-medium text-gray-900 dark:text-white">{{ role.name }}</div>
                <div class="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {{ role.description || '默认的AI助手，没有特定角色设定' }}
                </div>
              </button>
            </div>
          </div>

          <!-- Custom Role Description -->
          <div class="mb-6">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-3">自定义角色描述</h3>
            <textarea
              v-model="tempRoleDescription"
              rows="4"
              class="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="例如：你是一位专业的编程导师，擅长用简单易懂的方式解释复杂的编程概念..."
            ></textarea>
            <p class="text-sm text-gray-500 dark:text-gray-400 mt-2">
              设置AI的角色和行为方式，这将影响AI的回答风格和专业领域
            </p>
          </div>

          <!-- Action Buttons -->
          <div class="flex justify-end gap-3">
            <button
              @click="closeRoleSettings"
              class="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              取消
            </button>
            <button
              @click="saveRoleSettings"
              class="px-4 py-2 rounded-lg bg-primary-500 text-white hover:bg-primary-600 transition-colors"
            >
              保存设置
            </button>
          </div>
        </div>
      </div>

      <!-- 统一宠物选择组件 -->
      <PetSelector
        v-model="showPetSelection"
        title="选择你的萌宠"
        @select="selectPet"
      />

      <!-- Error Message -->
      <div v-if="error" class="mb-4 p-4 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-100 rounded-lg">
        {{ error }}
      </div>

      <!-- Messages Container -->
      <div
        class="messages-container mb-8 h-[calc(100vh-350px)] overflow-y-auto rounded-lg bg-white dark:bg-gray-800 p-6"
        @scroll="handleScroll"
      >
        <!-- Loading More Indicator -->
        <div v-if="loadingMore" class="text-center py-4">
          <div class="inline-flex items-center gap-2 text-gray-500 dark:text-gray-400">
            <div class="animate-spin rounded-full h-5 w-5 border-2 border-primary-500 border-t-transparent"></div>
            <span class="text-sm">加载更多历史记录...</span>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="messages.length === 0 && !loadingMore" class="text-center py-12">
          <div class="text-gray-400 dark:text-gray-500 text-lg mb-2">
            暂无聊天记录
          </div>
          <div class="text-gray-500 dark:text-gray-400 text-sm">
            开始与AI助手对话吧！
          </div>
        </div>

        <!-- Messages -->
        <div class="space-y-6">
          <div
            v-for="(message, index) in messages"
            :key="index"
            class="message-item"
            :class="{ 'animate-fade-in': index === messages.length - 1 }"
          >
            <!-- User Message -->
            <div v-if="message.type === 'user'" class="flex justify-end mb-6">
              <div class="max-w-[80%] flex items-end gap-2">
                <div class="flex flex-col items-end">
                  <div 
                    class="rounded-2xl rounded-tr-md px-4 py-3 shadow-sm"
                    :class="message.isSystemReminder 
                      ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200 border-l-4 border-orange-500' 
                      : 'bg-primary-500 text-white'"
                  >
                    <div v-if="message.isSystemReminder" class="flex items-center gap-2 mb-2">
                      <span class="text-sm font-medium">🔔 系统提醒</span>
                    </div>
                    <p class="whitespace-normal break-words">{{ message.content }}</p>
                    <img
                      v-if="message.image"
                      :src="message.image"
                      class="mt-3 rounded-lg max-w-full h-auto"
                      alt="Uploaded image"
                    />
                  </div>
                  <div class="text-xs text-gray-500 dark:text-gray-400 mt-2 text-right">
                    <span v-if="message.isSystemReminder">系统提醒 • </span>
                    {{ new Date(message.timestamp).toLocaleTimeString() }}
                  </div>
                </div>
                <!-- 用户头像 -->
                <div class="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0">
                  <img v-if="userAvatar" :src="userAvatar" alt="User Avatar" class="w-full h-full object-cover rounded-full">
                  <svg v-else class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>

            <!-- AI Response -->
            <div v-else-if="message.type === 'ai'" class="flex justify-start mb-6">
              <div class="max-w-[80%] flex items-end gap-2">
                <!-- 宠物头像 -->
                <div class="w-8 h-8 rounded-full border-2 border-primary-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <img 
                    v-if="currentPet" 
                    :src="currentPet.image" 
                    :alt="currentPet.name" 
                    class="w-full h-full object-contain"
                  >
                </div>
                <div class="flex flex-col">
                  <!-- 提醒消息特殊样式 -->
                  <div 
                    v-if="message.isReminder"
                    class="bg-gradient-to-r from-red-100 to-orange-100 dark:from-red-900 dark:to-orange-900 text-gray-900 dark:text-white rounded-2xl rounded-tl-md px-4 py-3 shadow-sm border-l-4 border-red-500 relative overflow-hidden"
                  >
                    <!-- 提醒类型标识 -->
                    <div class="absolute top-2 right-2 text-xs font-medium px-2 py-1 rounded-full bg-red-500 text-white">
                      {{ getReminderTypeText(message.reminderType) }}
                    </div>
                    <p class="whitespace-normal leading-relaxed break-words pr-16">{{ message.content }}</p>
                    <!-- 任务信息 -->
                    <div v-if="message.todo" class="mt-2 text-xs text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 rounded p-2">
                      <div class="font-medium">📋 {{ message.todo.value || message.todo.title }}</div>
                      <div v-if="message.todo.dueDate" class="text-gray-500">
                        截止时间: {{ new Date(message.todo.dueDate).toLocaleDateString() }}
                        <span v-if="message.todo.dueTime"> {{ message.todo.dueTime }}</span>
                      </div>
                      <div v-if="message.todo.priority" class="text-gray-500">
                        优先级: {{ getPriorityText(message.todo.priority) }}
                      </div>
                    </div>
                  </div>
                  <!-- 普通AI消息 -->
                  <div 
                    v-else
                    class="bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-2xl rounded-tl-md px-4 py-3 shadow-sm"
                  >
                    <p class="whitespace-normal leading-relaxed break-words">{{ message.content }}</p>
                  </div>
                  <div class="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {{ currentPet?.name || 'AI' }} • {{ new Date(message.timestamp).toLocaleTimeString() }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Error Message -->
            <div v-else-if="message.type === 'error'" class="flex justify-center mb-6">
              <div class="max-w-[80%] bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-100 rounded-lg p-4 shadow-sm">
                <p class="whitespace-normal break-words">{{ message.content }}</p>
                <div class="text-xs opacity-75 mt-2">
                  {{ new Date(message.timestamp).toLocaleTimeString() }}
                </div>
              </div>
            </div>
          </div>

          <!-- AI Typing Indicator -->
          <div v-if="isTyping" class="flex justify-start mb-6">
            <div class="max-w-[80%] flex items-end gap-2">
              <!-- 宠物头像 -->
              <div class="w-8 h-8 rounded-full border-2 border-primary-500 flex items-center justify-center flex-shrink-0 overflow-hidden">
                <img 
                  v-if="currentPet" 
                  :src="currentPet.image" 
                  :alt="currentPet.name" 
                  class="w-full h-full object-contain"
                >
              </div>
              <div class="flex flex-col">
                <div class="bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-2xl rounded-tl-md px-4 py-3 shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                    <span class="text-sm text-gray-500 dark:text-gray-400">{{ currentPet?.name || 'AI' }}正在思考中...</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Input Area -->
      <div class="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border border-gray-200 dark:border-gray-700">
        <!-- Image Preview -->
        <div v-if="imagePreview" class="mb-4 relative">
          <img
            :src="imagePreview"
            class="max-h-48 rounded-lg shadow-sm"
            alt="Preview"
          />
          <button
            @click="clearImage"
            class="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
          >
            <TrashIcon class="w-4 h-4" />
          </button>
        </div>

        <!-- Input Form -->
        <div class="flex gap-3">
          <!-- File Upload Button -->
          <label class="flex-shrink-0 p-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <PhotoIcon class="w-5 h-5" />
            <input
              type="file"
              accept="image/*"
              class="hidden"
              @change="handleImageUpload"
              :disabled="loading || isTyping"
            />
          </label>
          
          <!-- Message Input -->
          <div class="flex-1">
            <input
              v-model="newMessage"
              @keyup.enter="sendMessage"
              type="text"
              placeholder="和你的萌宠聊天吧..."
              class="w-full px-4 py-3 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none resize-none"
              :disabled="loading || isTyping"
              />
          </div>
          
          <!-- Action Buttons -->
          <div class="flex items-center gap-2">
          <button
            @click="sendMessage"
              :class="[
                'px-4 py-3 rounded-lg transition-colors flex items-center gap-2',
                (newMessage.trim() || imageFile) && !loading && !isTyping
                  ? 'bg-primary-500 text-white hover:bg-primary-600'
                  : 'bg-gray-200 dark:bg-gray-600 text-gray-400 cursor-not-allowed'
              ]"
              :disabled="loading || isTyping || (!newMessage.trim() && !imageFile)"
          >
              <div v-if="loading || isTyping" class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              <PaperAirplaneIcon v-else class="w-4 h-4" />
              {{ loading || isTyping ? '发送中' : '发送' }}
          </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 冥想弹窗 -->
    <MeditationModal
      :show="showMeditationModal"
      :currentPetImage="currentPet.image"
      :currentPetName="currentPet.name"
      :currentPetRole="currentPet.description"
      @close="closeMeditationModal"
    />
  </div>
</template>

<style scoped>
.messages-container {
  scrollbar-width: thin;
  scrollbar-color: theme('colors.primary.500') theme('colors.gray.200');
}

.messages-container::-webkit-scrollbar {
  width: 6px;
}

.messages-container::-webkit-scrollbar-track {
  background: theme('colors.gray.200');
  border-radius: 3px;
}

.messages-container::-webkit-scrollbar-thumb {
  background-color: theme('colors.primary.500');
  border-radius: 3px;
}

.dark .messages-container::-webkit-scrollbar-track {
  background: theme('colors.gray.700');
}

/* 淡入动画 */
@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in {
  animation: fade-in 0.3s ease-out;
}

/* 打字动画 */
.typing-indicator {
  display: flex;
  gap: 4px;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: theme('colors.primary.500');
  animation: typing 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  30% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 消息项悬停效果 */
.message-item:hover {
  transition: all 0.2s ease;
}

/* 对话气泡文本样式 */
.message-item p {
  word-wrap: break-word;
  overflow-wrap: break-word;
  white-space: normal;
  line-height: 1.5;
}

/* 确保对话气泡内容正确换行 */
.message-item .bg-gray-100 p,
.message-item .bg-primary-500 p,
.message-item .bg-red-100 p {
  white-space: normal !important;
  word-break: break-word;
  overflow-wrap: break-word;
}

/* 冥想弹窗动画 */
@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

.animate-pulse {
  animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style> 