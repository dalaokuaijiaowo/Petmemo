<template>
  <div v-if="visible" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
      <!-- 背景遮罩 -->
      <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" @click="closeModal"></div>

      <!-- 弹窗内容 -->
      <div class="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-white">每日签到</h3>
            <button @click="closeModal" class="text-white hover:text-gray-200 transition-colors">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <!-- 内容 -->
        <div class="px-6 py-6">
          <!-- 签到状态 -->
          <div v-if="!hasCheckedInToday" class="text-center mb-6">
            <div class="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
              <svg class="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">今日未签到</h4>
            <p class="text-gray-600 dark:text-gray-400">点击下方按钮完成签到，获得积分奖励！</p>
          </div>

          <div v-else class="text-center mb-6">
            <div class="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
              <svg class="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
            </div>
            <h4 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">今日已签到</h4>
            <p class="text-gray-600 dark:text-gray-400">获得 {{ todayEarned }} 积分奖励！</p>
          </div>

          <!-- 连续签到信息 -->
          <div class="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-6">
            <div class="flex items-center justify-between">
              <div>
                <div class="text-sm text-gray-600 dark:text-gray-400">连续签到</div>
                <div class="text-2xl font-bold text-purple-600 dark:text-purple-400">{{ consecutiveDays }} 天</div>
              </div>
              <div class="text-right">
                <div class="text-sm text-gray-600 dark:text-gray-400">下次签到</div>
                <div class="text-lg font-semibold text-green-600 dark:text-green-400">+{{ nextCheckInPoints }} 积分</div>
              </div>
            </div>
          </div>

          <!-- 签到按钮 -->
          <button v-if="!hasCheckedInToday" 
                  @click="handleCheckIn"
                  :disabled="loading"
                  class="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200">
            <span v-if="loading" class="flex items-center justify-center">
              <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              签到中...
            </span>
            <span v-else>立即签到</span>
          </button>

          <button v-else 
                  disabled
                  class="w-full bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 py-3 px-4 rounded-lg font-semibold cursor-not-allowed">
            今日已签到
          </button>

          <!-- 签到奖励说明 -->
          <div class="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h5 class="font-semibold text-gray-900 dark:text-white mb-3">签到奖励规则</h5>
            <div class="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <div class="flex justify-between">
                <span>基础签到</span>
                <span class="font-semibold text-green-600">+10 积分</span>
              </div>
              <div class="flex justify-between">
                <span>连续3天</span>
                <span class="font-semibold text-blue-600">+10 积分</span>
              </div>
              <div class="flex justify-between">
                <span>连续7天</span>
                <span class="font-semibold text-purple-600">+20 积分</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import membershipService from '../services/membershipService.js'

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['close', 'checkin-success'])

// 状态
const loading = ref(false)
const hasCheckedInToday = ref(false)
const consecutiveDays = ref(0)
const todayEarned = ref(0)

// 计算下次签到积分
const nextCheckInPoints = computed(() => {
  let points = 10 // 基础积分
  
  if (consecutiveDays.value >= 6) { // 明天就是第7天
    points += 20
  } else if (consecutiveDays.value >= 2) { // 明天就是第3天
    points += 10
  }
  
  return points
})

// 检查今日是否已签到
const checkTodayStatus = () => {
  const today = new Date().toDateString()
  const lastCheckIn = localStorage.getItem('last_checkin')
  hasCheckedInToday.value = lastCheckIn === today
  
  if (hasCheckedInToday.value) {
    // 获取今日获得的积分
    const history = membershipService.getPointHistory()
    const todayRecord = history.find(record => {
      const recordDate = new Date(record.date).toDateString()
      return recordDate === today && record.type === 'earn' && record.reason.includes('每日签到')
    })
    
    if (todayRecord) {
      todayEarned.value = todayRecord.points
    }
  }
  
  // 获取连续签到天数
  consecutiveDays.value = membershipService.getConsecutiveCheckInDays()
}

// 处理签到
const handleCheckIn = async () => {
  if (loading.value) return
  
  loading.value = true
  try {
    const result = await membershipService.dailyCheckIn()
    
    if (result.success) {
      hasCheckedInToday.value = true
      todayEarned.value = result.earned
      consecutiveDays.value = result.consecutiveDays
      
      ElMessage.success(`签到成功！获得 ${result.earned} 积分`)
      emit('checkin-success', result)
      
      // 延迟关闭弹窗
      setTimeout(() => {
        closeModal()
      }, 1500)
    }
  } catch (error) {
    ElMessage.error(error.message || '签到失败，请重试')
  } finally {
    loading.value = false
  }
}

// 关闭弹窗
const closeModal = () => {
  emit('close')
}

// 监听弹窗显示状态
onMounted(() => {
  checkTodayStatus()
})

// 当弹窗显示时检查状态
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    checkTodayStatus()
  }
})
</script>
