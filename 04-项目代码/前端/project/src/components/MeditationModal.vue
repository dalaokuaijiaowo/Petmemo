<template>
  <div v-if="show" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
      <!-- 背景遮罩 -->
      <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" @click="closeModal"></div>
      <!-- 弹窗内容 -->
      <div class="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-white">陪伴冥想</h3>
            <button @click="closeModal" class="text-white hover:text-gray-200 transition-colors">✕</button>
          </div>
        </div>
        <!-- 内容 -->
        <div class="px-6 py-6">
          <!-- AI建议 -->
          <div v-if="!isMeditating && meditationAIResponse" class="text-center mb-6">
            <div class="flex items-center justify-center mb-4">
              <img :src="currentPetImage" :alt="currentPetName" class="w-16 h-16 rounded-full object-cover border-4 border-white shadow-lg"/>
            </div>
            <p class="text-gray-700 dark:text-gray-300">{{ meditationAIResponse }}</p>
          </div>
          <!-- 冥想模式选择 -->
          <div v-if="!isMeditating" class="mb-6">
            <h4 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">选择冥想模式</h4>
            <div class="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1 mb-4">
              <button 
                @click="meditationMode = 'countdown'" 
                :class="[
                  'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors',
                  meditationMode === 'countdown' 
                    ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                ]"
              >
                倒计时模式
              </button>
              <button 
                @click="meditationMode = 'timer'" 
                :class="[
                  'flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors',
                  meditationMode === 'timer' 
                    ? 'bg-white dark:bg-gray-600 text-purple-600 dark:text-purple-400 shadow-sm' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                ]"
              >
                计时模式
              </button>
            </div>
            <div v-if="meditationMode === 'countdown'" class="space-y-4">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300">选择冥想时长</label>
              <div class="grid grid-cols-3 gap-3">
                <button 
                  v-for="duration in [5, 10, 15, 20, 30, 45]" 
                  :key="duration" 
                  @click="meditationDuration = duration" 
                  :class="[
                    'py-3 px-4 rounded-lg border-2 transition-colors text-sm font-medium',
                    meditationDuration === duration
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                      : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-purple-300 dark:hover:border-purple-600'
                  ]"
                >
                  {{ duration }}分钟
                </button>
              </div>
            </div>
            <div v-else class="text-center py-4">
              <div class="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-green-400 to-blue-400 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" />
                </svg>
              </div>
              <p class="text-gray-600 dark:text-gray-400">点击开始后，您可以自由冥想，完成后点击停止即可</p>
            </div>
          </div>
          <!-- 冥想进行中 -->
          <div v-if="isMeditating && !meditationEndAIResponse" class="text-center mb-6">
            <div class="flex items-center justify-center mb-4">
              <img :src="currentPetImage" :alt="currentPetName" class="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg animate-pulse"/>
            </div>
            <div class="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {{ meditationMode === 'countdown' ? formatTime(meditationTimeLeft) : formatTime(meditationElapsed) }}
            </div>
            <div v-if="meditationAIResponse" class="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-4">
              <p class="text-gray-700 dark:text-gray-300">{{ meditationAIResponse }}</p>
            </div>
          </div>
          <!-- 冥想结束 -->
          <div v-if="meditationEndAIResponse" class="text-center mb-6">
            <div class="flex items-center justify-center mb-4">
              <img :src="currentPetImage" :alt="currentPetName" class="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg"/>
            </div>
            <h4 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">冥想结束</h4>
            <div class="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-4">
              <p class="text-gray-700 dark:text-gray-300">{{ meditationEndAIResponse }}</p>
            </div>
          </div>
          <!-- 按钮区域 -->
          <div class="flex gap-3">
            <button 
              v-if="!isMeditating && !meditationEndAIResponse" 
              @click="startMeditationTimer" 
              :disabled="meditationMode === 'countdown' && meditationDuration <= 0" 
              class="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              开始冥想
            </button>
            <button 
              v-if="isMeditating && meditationMode === 'timer'" 
              @click="stopMeditationTimer(); endMeditation()" 
              class="flex-1 bg-gradient-to-r from-red-600 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-red-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200"
            >
              停止冥想
            </button>
            <button 
              v-if="!isMeditating" 
              @click="closeModal" 
              class="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-lg font-semibold hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
            >
              关闭
            </button>
          </div>
          <!-- 加载状态 -->
          <div v-if="loadingAI" class="text-center py-4">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            <p class="text-gray-600 dark:text-gray-400 mt-2">AI正在为您准备冥想指导...</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { API_BASE_URL } from '../services/config.js'
import authService from '../services/authService.js'

// Props
const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  currentPetImage: {
    type: String,
    required: true
  },
  currentPetName: {
    type: String,
    required: true
  },
  currentPetRole: {
    type: String,
    required: true
  }
})

// Emits
const emit = defineEmits(['close'])

// 冥想相关状态
const meditationMode = ref('countdown') // 'countdown' 或 'timer'
const meditationDuration = ref(0) // 冥想时长（分钟）
const meditationTimeLeft = ref(0) // 剩余时间（秒）
const meditationElapsed = ref(0) // 已过时间（秒）
const isMeditating = ref(false)
const meditationTimer = ref(null)
const meditationAIResponse = ref('')
const meditationEndAIResponse = ref('')
const loadingAI = ref(false)

// 关闭弹窗
const closeModal = () => {
  stopMeditationTimer()
  meditationTimeLeft.value = 0
  meditationElapsed.value = 0
  meditationAIResponse.value = ''
  meditationEndAIResponse.value = ''
  meditationDuration.value = 0
  isMeditating.value = false
  emit('close')
}

// 获取AI建议的冥想时长
const getMeditationDurationSuggestion = async () => {
  try {
    loadingAI.value = true
    const prompt = `${props.currentPetRole}\n\n请你返回简短的话帮助用户选择冥想时长`
    
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: prompt })
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.data && result.data.answer) {
        meditationAIResponse.value = result.data.answer
      } else if (result.answer) {
        meditationAIResponse.value = result.answer
      } else {
        meditationAIResponse.value = '请选择适合您的冥想时长'
      }
    } else {
      console.error('AI建议请求失败:', response.status, response.statusText)
      meditationAIResponse.value = '请选择适合您的冥想时长'
    }
  } catch (error) {
    console.error('获取AI建议失败:', error)
    meditationAIResponse.value = '请选择适合您的冥想时长'
  } finally {
    loadingAI.value = false
  }
}

// 开始冥想计时
const startMeditationTimer = async () => {
  if (meditationMode.value === 'countdown' && meditationDuration.value <= 0) {
    ElMessage.warning('请选择冥想时长')
    return
  }
  
  isMeditating.value = true
  
  if (meditationMode.value === 'countdown') {
    meditationTimeLeft.value = meditationDuration.value * 60
    meditationTimer.value = setInterval(() => {
      meditationTimeLeft.value--
      if (meditationTimeLeft.value <= 0) {
        stopMeditationTimer()
        endMeditation().catch(error => {
          console.error('结束冥想失败:', error)
        })
      }
    }, 1000)
  } else {
    meditationElapsed.value = 0
    meditationTimer.value = setInterval(() => {
      meditationElapsed.value++
    }, 1000)
  }
  
  // 获取AI冥想指导
  await getMeditationGuidance()
}

// 停止冥想计时
const stopMeditationTimer = () => {
  isMeditating.value = false
  if (meditationTimer.value) {
    clearInterval(meditationTimer.value)
    meditationTimer.value = null
  }
}

// 获取AI冥想指导
const getMeditationGuidance = async () => {
  try {
    const prompt = `${props.currentPetRole}\n\n请用宠物的角色设定和固定的提示词让AI返回一段帮助用户宁静放松且符合宠物角色设定的话语`
    
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: prompt })
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.data && result.data.answer) {
        meditationAIResponse.value = result.data.answer
      } else if (result.answer) {
        meditationAIResponse.value = result.answer
      } else {
        meditationAIResponse.value = '请放松身心，享受这段宁静时光'
      }
    } else {
      console.error('AI指导请求失败:', response.status, response.statusText)
      meditationAIResponse.value = '请放松身心，享受这段宁静时光'
    }
  } catch (error) {
    console.error('获取AI指导失败:', error)
    meditationAIResponse.value = '请放松身心，享受这段宁静时光'
  }
}

// 结束冥想
const endMeditation = async () => {
  try {
    // 清除进行中的AI响应，避免重复显示
    meditationAIResponse.value = ''
    
    const duration = meditationMode.value === 'countdown' 
      ? meditationDuration.value 
      : Math.floor(meditationElapsed.value / 60)
    
    const prompt = `${props.currentPetRole}\n\n刚刚用户在你的陪伴下进行了${duration}分钟的冥想休息，请关心一下用户休息的好不好`
    
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: prompt })
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.data && result.data.answer) {
        meditationEndAIResponse.value = result.data.answer
      } else if (result.answer) {
        meditationEndAIResponse.value = result.answer
      } else {
        meditationEndAIResponse.value = '冥想结束了，希望您感觉轻松愉快！'
      }
    } else {
      console.error('AI结束语请求失败:', response.status, response.statusText)
      meditationEndAIResponse.value = '冥想结束了，希望您感觉轻松愉快！'
    }
  } catch (error) {
    console.error('获取AI结束语失败:', error)
    meditationEndAIResponse.value = '冥想结束了，希望您感觉轻松愉快！'
  }
}

// 格式化时间显示
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// 监听show变化，当弹窗打开时获取AI建议
import { watch } from 'vue'
watch(() => props.show, (newVal) => {
  if (newVal) {
    getMeditationDurationSuggestion()
  }
})

// 组件卸载时清理定时器
onUnmounted(() => {
  if (meditationTimer.value) {
    clearInterval(meditationTimer.value)
  }
})
</script>

<style scoped>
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
