<template>
  <div v-if="visible" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
      <!-- 背景遮罩 -->
      <div class="fixed inset-0 bg-black bg-opacity-50 transition-opacity" @click="closeModal"></div>

      <!-- 弹窗内容 -->
      <div class="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-green-400 to-blue-500 px-6 py-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-white">🎉 任务完成！</h3>
            <button @click="closeModal" class="text-white hover:text-gray-200 transition-colors">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <!-- 内容 -->
        <div class="px-6 py-6 text-center">
          <!-- 奖励图标 -->
          <div class="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-bounce">
            <svg class="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </div>

          <!-- 奖励信息 -->
          <h4 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">恭喜完成任务！</h4>
          <p class="text-gray-600 dark:text-gray-400 mb-4">{{ taskName }}</p>

          <!-- 积分奖励 -->
          <div class="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg p-4 mb-6">
            <div class="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">+{{ points }} 积分</div>
            <div class="text-sm text-gray-600 dark:text-gray-400">积分已添加到您的账户</div>
          </div>

          <!-- 当前积分 -->
          <div class="text-center">
            <div class="text-sm text-gray-500 dark:text-gray-400 mb-1">当前总积分</div>
            <div class="text-2xl font-bold text-purple-600 dark:text-purple-400">{{ currentPoints }}</div>
          </div>

          <!-- 按钮 -->
          <div class="mt-6 flex space-x-3">
            <button
              @click="closeModal"
              class="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg font-medium hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
            >
              知道了
            </button>
            <button
              @click="goToMembership"
              class="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 px-4 rounded-lg font-medium hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              查看会员
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import membershipService from '../services/membershipService.js'

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  taskName: {
    type: String,
    default: '任务'
  },
  points: {
    type: Number,
    default: 5
  }
})

// Emits
const emit = defineEmits(['close'])

// Router
const router = useRouter()

// 状态
const currentPoints = ref(0)

// 获取当前积分
const getCurrentPoints = () => {
  currentPoints.value = membershipService.getPoints()
}

// 关闭弹窗
const closeModal = () => {
  emit('close')
}

// 跳转到会员中心
const goToMembership = () => {
  closeModal()
  router.push('/membership')
}

// 监听弹窗显示状态
onMounted(() => {
  getCurrentPoints()
})

// 当弹窗显示时获取积分
watch(() => props.visible, (newVisible) => {
  if (newVisible) {
    getCurrentPoints()
  }
})
</script>
