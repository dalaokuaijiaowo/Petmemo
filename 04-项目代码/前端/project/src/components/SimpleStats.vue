<template>
  <div class="max-w-7xl mx-auto px-4 py-8">
    <!-- 头部 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <button @click="goBack" class="p-2 text-gray-500 hover:text-gray-700">
            <ArrowLeftIcon class="h-6 w-6" />
          </button>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white">数据统计</h2>
        </div>
        <div class="flex items-center gap-2">
          <button @click="manualRefresh" :disabled="loading" class="p-2 text-gray-500 hover:text-gray-700">
            <ArrowPathIcon class="h-5 w-5" :class="{ 'animate-spin': loading }" />
          </button>
          <button @click="exportStats" class="px-3 py-1 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600">
            导出数据
          </button>
        </div>
      </div>
    </div>

    <!-- 总体统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">总待办事项</p>
            <p class="text-3xl font-bold text-gray-900 dark:text-white">{{ stats.total || 0 }}</p>
          </div>
          <div class="p-3 bg-blue-100 rounded-full">
            <div class="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">📝</span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">已完成</p>
            <p class="text-3xl font-bold text-green-600">{{ stats.completed || 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">完成率: {{ completionRate }}%</p>
          </div>
          <div class="p-3 bg-green-100 rounded-full">
            <div class="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">✅</span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">进行中</p>
            <p class="text-3xl font-bold text-yellow-600">{{ stats.pending || 0 }}</p>
          </div>
          <div class="p-3 bg-yellow-100 rounded-full">
            <div class="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">⏳</span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">已逾期</p>
            <p class="text-3xl font-bold text-red-600">{{ stats.overdue || 0 }}</p>
          </div>
          <div class="p-3 bg-red-100 rounded-full">
            <div class="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">⚠️</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 调试信息 -->
    <div class="bg-gray-100 dark:bg-gray-700 rounded-lg p-4">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-2">调试信息</h3>
      <pre class="text-sm text-gray-600 dark:text-gray-400">{{ debugInfo }}</pre>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 p-4 rounded-lg">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="fixed bottom-4 right-4 max-w-md">
      <div class="bg-red-100 text-red-700 px-4 py-3 rounded-lg shadow-lg">
        {{ error }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ArrowLeftIcon, ArrowPathIcon } from '@heroicons/vue/24/outline'
import { useRouter } from 'vue-router'
import authService from '../services/authService.js'
import { API_BASE_URL } from '../services/config.js'

const router = useRouter()

// 状态
const stats = ref({})
const todayTodos = ref([])
const allTodos = ref([])
const loading = ref(false)
const error = ref(null)

// 获取统计信息
const fetchStats = async () => {
  try {
    loading.value = true
    error.value = null
    
    console.log('开始获取统计数据...')
    
    // 获取统计数据
    const statsResponse = await authService.authenticatedFetch(`${API_BASE_URL}/stats`)
    console.log('统计API响应状态:', statsResponse.status)
    
    if (statsResponse.ok) {
      const statsData = await statsResponse.json()
      console.log('统计API响应数据:', statsData)
      
      // 处理不同的响应格式
      if (statsData.success && statsData.data) {
        stats.value = statsData.data
      } else if (statsData.total !== undefined) {
        stats.value = statsData
      } else {
        console.warn('统计API响应格式异常:', statsData)
        stats.value = { total: 0, completed: 0, pending: 0, overdue: 0 }
      }
    } else {
      console.error('统计API请求失败:', statsResponse.status, statsResponse.statusText)
    }
    
    // 获取今日待办
    const todayResponse = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo/today`)
    if (todayResponse.ok) {
      const todayData = await todayResponse.json()
      if (todayData.success && todayData.data) {
        todayTodos.value = todayData.data
      } else if (Array.isArray(todayData)) {
        todayTodos.value = todayData
      } else {
        todayTodos.value = []
      }
    }
    
    // 获取所有待办
    const allResponse = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo`)
    if (allResponse.ok) {
      const allData = await allResponse.json()
      if (allData.success && allData.data) {
        allTodos.value = allData.data
      } else if (Array.isArray(allData)) {
        allTodos.value = allData
      } else {
        allTodos.value = []
      }
    }
    
    console.log('获取到的数据:', {
      stats: stats.value,
      todayTodos: todayTodos.value.length,
      allTodos: allTodos.value.length
    })
    
  } catch (err) {
    error.value = err.message
    console.error('获取统计信息失败:', err)
  } finally {
    loading.value = false
  }
}

// 手动刷新
const manualRefresh = async () => {
  await fetchStats()
}

// 返回主页
const goBack = () => {
  router.push('/')
}

// 导出统计数据
const exportStats = () => {
  const exportData = {
    导出时间: new Date().toLocaleString('zh-CN'),
    统计数据: stats.value,
    今日待办: todayTodos.value,
    所有待办: allTodos.value
  }
  
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `待办事项统计_${new Date().toISOString().split('T')[0]}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 计算属性
const completionRate = computed(() => {
  if (!stats.value.total) return 0
  return Math.round((stats.value.completed / stats.value.total) * 100)
})

const debugInfo = computed(() => {
  return JSON.stringify({
    stats: stats.value,
    todayTodosCount: todayTodos.value.length,
    allTodosCount: allTodos.value.length,
    completionRate: completionRate.value
  }, null, 2)
})

// 组件挂载时获取数据
onMounted(() => {
  fetchStats()
})
</script>

<style scoped>
/* 可以添加自定义样式 */
</style>
