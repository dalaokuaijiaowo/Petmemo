<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900 dark:to-indigo-900">
    <!-- 头部横幅 -->
    <div class="bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-white py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="text-4xl font-bold mb-4">会员中心</h1>
        <p class="text-xl opacity-90">解锁更多特权，享受专属服务</p>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- 当前会员状态 -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 mb-8">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-4">
            <div class="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
              <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </div>
            <div>
              <h2 class="text-2xl font-bold text-gray-900 dark:text-white">{{ currentMembership.name }}</h2>
              <p class="text-gray-600 dark:text-gray-400">{{ currentMembership.description }}</p>
            </div>
          </div>
          <div class="text-right">
            <div class="text-3xl font-bold text-purple-600 dark:text-purple-400">{{ userPoints }}</div>
            <div class="text-sm text-gray-500 dark:text-gray-400">当前积分</div>
          </div>
        </div>
        
        <!-- 进度条 -->
        <div class="mt-6">
          <div class="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
            <span>距离下一等级还需 {{ pointsToNextLevel }} 积分</span>
            <span>{{ Math.round((userPoints / nextLevelPoints) * 100) }}%</span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
            <div class="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all duration-500" 
                 :style="{ width: Math.min((userPoints / nextLevelPoints) * 100, 100) + '%' }"></div>
          </div>
        </div>
      </div>

      <!-- 会员等级卡片 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div v-for="level in membershipLevels" :key="level.id" 
             class="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-2 transition-all duration-300 hover:shadow-xl"
             :class="level.id === currentMembership.id ? 'border-purple-500 ring-2 ring-purple-200' : 'border-gray-200 dark:border-gray-700'">
          <div class="text-center">
            <div class="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl"
                 :class="getLevelColor(level.id)">
              {{ level.icon }}
            </div>
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">{{ level.name }}</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">{{ level.description }}</p>
            <div class="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-2">{{ level.pointsRequired }}</div>
            <div class="text-xs text-gray-500 dark:text-gray-400">所需积分</div>
          </div>
        </div>
      </div>

      <!-- 会员特权 -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 mb-8">
        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-6">会员特权</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div v-for="benefit in currentBenefits" :key="benefit.id" 
               class="flex items-start space-x-3 p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
            <div class="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
              <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
            </div>
            <div>
              <h4 class="font-semibold text-gray-900 dark:text-white">{{ benefit.name }}</h4>
              <p class="text-sm text-gray-600 dark:text-gray-400">{{ benefit.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 积分获取方式 -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 mb-8">
        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-6">如何获取积分</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div v-for="method in pointMethods" :key="method.id" 
               class="text-center p-6 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-purple-300 dark:hover:border-purple-600 transition-colors">
            <div class="w-12 h-12 mx-auto mb-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center">
              <svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 class="font-semibold text-gray-900 dark:text-white mb-2">{{ method.name }}</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-3">{{ method.description }}</p>
            <div class="text-lg font-bold text-green-600 dark:text-green-400">+{{ method.points }} 积分</div>
          </div>
        </div>
      </div>

      <!-- 积分历史 -->
      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-6">积分历史</h3>
        <div class="space-y-4">
          <div v-for="record in pointHistory" :key="record.id" 
               class="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
            <div class="flex items-center space-x-3">
              <div class="w-8 h-8 rounded-full flex items-center justify-center"
                   :class="record.type === 'earn' ? 'bg-green-100 dark:bg-green-900/20' : 'bg-red-100 dark:bg-red-900/20'">
                <svg class="w-4 h-4" :class="record.type === 'earn' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'" 
                     fill="currentColor" viewBox="0 0 20 20">
                  <path v-if="record.type === 'earn'" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  <path v-else d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div>
                <div class="font-medium text-gray-900 dark:text-white">{{ record.description }}</div>
                <div class="text-sm text-gray-500 dark:text-gray-400">{{ formatDate(record.date) }}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="font-semibold" :class="record.type === 'earn' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'">
                {{ record.type === 'earn' ? '+' : '-' }}{{ record.points }}
              </div>
              <div class="text-sm text-gray-500 dark:text-gray-400">积分</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import membershipService from '../services/membershipService.js'

// 会员等级数据
const membershipLevels = ref([
  {
    id: 'bronze',
    name: '青铜会员',
    icon: '🥉',
    description: '新手入门',
    pointsRequired: 0,
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
  },
  {
    id: 'silver',
    name: '白银会员',
    icon: '🥈',
    description: '进阶用户',
    pointsRequired: 100,
    color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
  },
  { 
    id: 'gold',
    name: '黄金会员',
    icon: '🥇',
    description: '资深用户',
    pointsRequired: 500,
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
  },
  {
    id: 'platinum',
    name: '铂金会员',
    icon: '💎',
    description: '顶级用户',
    pointsRequired: 2000,
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
  }
])

// 会员特权数据
const benefits = ref({
  bronze: [
    { id: 1, name: '基础功能', description: '使用所有基础功能' },
    { id: 2, name: '标准客服', description: '工作日客服支持' }
  ],
  silver: [
    { id: 1, name: '基础功能', description: '使用所有基础功能' },
    { id: 2, name: '优先客服', description: '7×24小时客服支持' },
    { id: 3, name: '专属主题', description: '解锁专属界面主题' },
    { id: 4, name: '数据导出', description: '支持数据导出功能' }
  ],
  gold: [
    { id: 1, name: '基础功能', description: '使用所有基础功能' },
    { id: 2, name: 'VIP客服', description: '专属客服经理' },
    { id: 3, name: '高级主题', description: '解锁所有主题' },
    { id: 4, name: '数据备份', description: '云端数据备份' },
    { id: 5, name: '高级统计', description: '详细数据分析报告' },
    { id: 6, name: 'API访问', description: '开放API接口' }
  ],
  platinum: [
    { id: 1, name: '所有功能', description: '解锁所有功能' },
    { id: 2, name: '专属服务', description: '一对一专属服务' },
    { id: 3, name: '定制开发', description: '个性化功能定制' },
    { id: 4, name: '优先更新', description: '优先体验新功能' },
    { id: 5, name: '无限存储', description: '无限制数据存储' },
    { id: 6, name: '企业支持', description: '企业级技术支持' }
  ]
})

// 积分获取方式
const pointMethods = ref([
  {
    id: 1,
    name: '每日签到',
    description: '每天登录签到',
    points: 10
  },
  {
    id: 2,
    name: '完成任务',
    description: '完成待办任务',
    points: 5
  },
  {
    id: 3,
    name: '连续使用',
    description: '连续使用7天',
    points: 50
  },
  {
    id: 4,
    name: '邀请好友',
    description: '成功邀请新用户',
    points: 100
  },
  {
    id: 5,
    name: '反馈建议',
    description: '提供有价值的反馈',
    points: 20
  },
  {
    id: 6,
    name: '分享应用',
    description: '分享应用到社交平台',
    points: 30
  }
])

// 积分历史记录
const pointHistory = ref([
  {
    id: 1,
    type: 'earn',
    description: '每日签到',
    points: 10,
    date: new Date(Date.now() - 24 * 60 * 60 * 1000)
  },
  {
    id: 2,
    type: 'earn',
    description: '完成任务：学习Vue.js',
    points: 5,
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  },
  {
    id: 3,
    type: 'earn',
    description: '连续使用奖励',
    points: 50,
    date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  },
  {
    id: 4,
    type: 'spend',
    description: '兑换主题皮肤',
    points: 100,
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  }
])

// 用户数据
const userPoints = ref(1250)
const currentMembership = computed(() => {
  const level = membershipLevels.value.find(l => l.pointsRequired <= userPoints.value)
  return level || membershipLevels.value[0]
})

const nextLevel = computed(() => {
  const currentIndex = membershipLevels.value.findIndex(l => l.id === currentMembership.value.id)
  if (currentIndex < membershipLevels.value.length - 1) {
    return membershipLevels.value[currentIndex + 1]
  }
  return null
})

const nextLevelPoints = computed(() => {
  return nextLevel.value ? nextLevel.value.pointsRequired : currentMembership.value.pointsRequired
})

const pointsToNextLevel = computed(() => {
  if (!nextLevel.value) return 0
  return Math.max(0, nextLevel.value.pointsRequired - userPoints.value)
})

const currentBenefits = computed(() => {
  return benefits.value[currentMembership.value.id] || []
})

// 获取等级颜色
const getLevelColor = (levelId) => {
  const level = membershipLevels.value.find(l => l.id === levelId)
  return level ? level.color : ''
}

// 格式化日期
const formatDate = (date) => {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

// 模拟获取用户数据
onMounted(async () => {
  try {
    // 获取真实的用户会员数据
    const userData = await membershipService.getUserMembership()
    userPoints.value = userData.points
    
    // 更新积分历史
    const history = userData.history
    if (history && history.length > 0) {
      pointHistory.value = history.map(record => ({
        ...record,
        date: new Date(record.date)
      }))
    }
    
    // 计算当前等级和下一等级信息
    const currentLevel = userData.level
    const nextLevel = userData.nextLevel
    const pointsToNext = userData.pointsToNextLevel
    
    // 更新计算属性
    nextLevelPoints.value = nextLevel ? nextLevel.pointsRequired : currentLevel.pointsRequired
    pointsToNextLevel.value = pointsToNext
  } catch (error) {
    console.error('获取会员数据失败:', error)
    ElMessage.error('获取会员数据失败')
  }
})
</script>
