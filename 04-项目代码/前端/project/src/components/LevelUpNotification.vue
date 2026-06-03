<template>
  <div v-if="visible" class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
      <!-- 背景遮罩 -->
      <div class="fixed inset-0 bg-black bg-opacity-50 transition-opacity"></div>

      <!-- 弹窗内容 -->
      <div class="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
        <!-- 头部 -->
        <div class="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 px-6 py-4">
          <div class="text-center">
            <h3 class="text-2xl font-bold text-white">🎊 恭喜升级！</h3>
          </div>
        </div>

        <!-- 内容 -->
        <div class="px-6 py-6 text-center">
          <!-- 升级图标 -->
          <div class="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-pulse">
            <div class="text-6xl">🎉</div>
          </div>

          <!-- 升级信息 -->
          <h4 class="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            恭喜您升级到 {{ newLevel.name }}！
          </h4>
          <p class="text-gray-600 dark:text-gray-400 mb-6">
            您的努力得到了回报，解锁了更多特权！
          </p>

          <!-- 新特权 -->
          <div class="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-lg p-4 mb-6">
            <h5 class="font-semibold text-gray-900 dark:text-white mb-3">新解锁的特权</h5>
            <div class="space-y-2">
              <div v-for="privilege in newPrivileges" :key="privilege.id" 
                   class="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
                <svg class="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                </svg>
                <span>{{ privilege.name }}</span>
              </div>
            </div>
          </div>

          <!-- 升级奖励 -->
          <div class="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-4 mb-6">
            <div class="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-1">+{{ upgradeBonus }} 积分</div>
            <div class="text-sm text-gray-600 dark:text-gray-400">升级奖励积分</div>
          </div>

          <!-- 按钮 -->
          <div class="flex space-x-3">
            <button
              @click="closeModal"
              class="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-200"
            >
              太棒了！
            </button>
            <button
              @click="goToMembership"
              class="flex-1 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-lg font-semibold hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
            >
              查看特权
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import membershipService from '../services/membershipService.js'

// Props
const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  newLevel: {
    type: Object,
    default: () => ({})
  }
})

// Emits
const emit = defineEmits(['close'])

// Router
const router = useRouter()

// 计算新特权
const newPrivileges = computed(() => {
  if (!props.newLevel.id) return []
  
  const currentPrivileges = membershipService.getPrivilegesByLevel(props.newLevel.id)
  const previousLevel = getPreviousLevel(props.newLevel.level)
  const previousPrivileges = previousLevel ? membershipService.getPrivilegesByLevel(previousLevel.id) : []
  
  // 找出新增的特权
  return currentPrivileges.filter(current => 
    !previousPrivileges.some(previous => previous.id === current.id)
  )
})

// 获取上一等级
const getPreviousLevel = (currentLevel) => {
  const levels = [
    { id: 'bronze', name: '青铜会员', level: 1 },
    { id: 'silver', name: '白银会员', level: 2 },
    { id: 'gold', name: '黄金会员', level: 3 },
    { id: 'platinum', name: '铂金会员', level: 4 }
  ]
  
  if (currentLevel > 1) {
    return levels.find(l => l.level === currentLevel - 1)
  }
  return null
}

// 升级奖励积分
const upgradeBonus = computed(() => {
  const level = props.newLevel.level
  switch (level) {
    case 2: return 100  // 升级到白银
    case 3: return 300  // 升级到黄金
    case 4: return 500  // 升级到铂金
    default: return 0
  }
})

// 关闭弹窗
const closeModal = () => {
  emit('close')
}

// 跳转到会员中心
const goToMembership = () => {
  closeModal()
  router.push('/membership')
}

// 自动关闭（5秒后）
onMounted(() => {
  if (props.visible) {
    setTimeout(() => {
      closeModal()
    }, 5000)
  }
})
</script>

