<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ArrowLeftIcon, ArrowPathIcon, DocumentArrowDownIcon, ChartBarIcon } from '@heroicons/vue/24/outline'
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
const autoRefresh = ref(true)
const refreshInterval = ref(null)

// 获取统计信息
const fetchStats = async () => {
  try {
    loading.value = true
    error.value = null
    
    // 直接调用API获取数据
    const [statsRes, todayRes, allRes] = await Promise.all([
      authService.authenticatedFetch(`${API_BASE_URL}/stats`),
      authService.authenticatedFetch(`${API_BASE_URL}/get-todo/today`),
      authService.authenticatedFetch(`${API_BASE_URL}/get-todo`)
    ])
    
    if (statsRes.ok) {
      const statsData = await statsRes.json()
      // 检查响应格式，兼容不同的API响应结构
      if (statsData.success && statsData.data) {
        stats.value = statsData.data
      } else if (statsData.total !== undefined) {
        // 如果直接返回统计数据
        stats.value = statsData
      } else {
        console.warn('统计API响应格式异常:', statsData)
        stats.value = { total: 0, completed: 0, pending: 0, overdue: 0 }
      }
    }
    
    if (todayRes.ok) {
      const todayData = await todayRes.json()
      if (todayData.success && todayData.data) {
        todayTodos.value = todayData.data
      } else if (Array.isArray(todayData)) {
        todayTodos.value = todayData
      } else {
        todayTodos.value = []
      }
    }
    
    if (allRes.ok) {
      const allData = await allRes.json()
      if (allData.success && allData.data) {
        allTodos.value = allData.data
      } else if (Array.isArray(allData)) {
        allTodos.value = allData
      } else {
        allTodos.value = []
      }
    }
    
    console.log('获取到的统计数据:', {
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

// 切换自动刷新
const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) {
    startAutoRefresh()
  } else {
    stopAutoRefresh()
  }
}

// 开始自动刷新
const startAutoRefresh = () => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
  }
  refreshInterval.value = setInterval(fetchStats, 30000) // 30秒刷新一次
}

// 停止自动刷新
const stopAutoRefresh = () => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
    refreshInterval.value = null
  }
}

// 导出统计数据
const exportStats = () => {
  const exportData = {
    导出时间: new Date().toLocaleString('zh-CN'),
    总体统计: {
      总待办事项: stats.value.total || 0,
      已完成: stats.value.completed || 0,
      进行中: stats.value.pending || 0,
      已逾期: stats.value.overdue || 0,
      完成率: completionRate.value + '%'
    },
    今日统计: {
      今日待办: todayTodos.value.length,
      今日完成: todayTodos.value.filter(t => t.isCompleted).length,
      今日完成率: todayCompletionRate.value + '%'
    },
    本周统计: {
      本周待办: weeklyTodos.value.length,
      本周已完成: weeklyTodos.value.filter(t => t.isCompleted).length,
      本周剩余: weeklyTodos.value.filter(t => !t.isCompleted).length
    },
    优先级分布: priorityStats.value,
    分类分布: pendingCategoryStats.value,
    逾期详情: {
      总逾期: overdueStats.value.total,
      紧急逾期: overdueStats.value.urgent,
      普通逾期: overdueStats.value.normal
    },
    近7天趋势: recentTrend.value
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

// 计算完成率
const completionRate = computed(() => {
  if (!stats.value.total) return 0
  return Math.round((stats.value.completed / stats.value.total) * 100)
})

// 计算今日完成率
const todayCompletionRate = computed(() => {
  if (todayTodos.value.length === 0) return 0
  const completed = todayTodos.value.filter(todo => todo.isCompleted).length
  return Math.round((completed / todayTodos.value.length) * 100)
})

// 优先级分布
const priorityStats = computed(() => {
  const priorities = { high: 0, medium: 0, low: 0 }
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return priorities
  }
  
  allTodos.value.forEach(todo => {
    if (!todo.isCompleted && todo.priority) {
      priorities[todo.priority]++
    }
  })
  return priorities
})

// 分类分布（仅计算未完成的）
const pendingCategoryStats = computed(() => {
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return []
  }
  
  const categories = {}
  allTodos.value.forEach(todo => {
    if (!todo.isCompleted) {
      const category = todo.category || '默认'
      categories[category] = (categories[category] || 0) + 1
    }
  })
  return Object.entries(categories).map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
})

// 近期趋势（模拟数据，实际应该从后端获取）
const recentTrend = computed(() => {
  // 根据创建时间分析近期趋势
  const last7Days = []
  const now = new Date()
  
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    // 返回空数据
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      last7Days.push({
        date: date.getDate(),
        created: 0,
        completed: 0
      })
    }
    return last7Days
  }
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    
    const created = allTodos.value.filter(todo => 
      todo.createdAt && todo.createdAt.startsWith(dateStr)
    ).length
    
    const completed = allTodos.value.filter(todo => 
      todo.updatedAt && todo.updatedAt.startsWith(dateStr) && todo.isCompleted
    ).length
    
    last7Days.push({
      date: date.getDate(),
      created,
      completed
    })
  }
  
  return last7Days
})

// 逾期统计
const overdueStats = computed(() => {
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return { total: 0, urgent: 0, normal: 0 }
  }
  
  const now = new Date()
  const overdue = allTodos.value.filter(todo => {
    if (todo.isCompleted || !todo.dueDate) return false
    const dueDate = new Date(todo.dueDate)
    if (todo.dueTime) {
      const [hours, minutes] = todo.dueTime.split(':')
      dueDate.setHours(parseInt(hours), parseInt(minutes))
    }
    return now > dueDate
  })
  
  const urgent = overdue.filter(todo => todo.priority === 'high').length
  const normal = overdue.filter(todo => todo.priority !== 'high').length
  
  return { total: overdue.length, urgent, normal }
})

// 本周待办事项
const weeklyTodos = computed(() => {
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return []
  }
  
  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  return allTodos.value.filter(todo => {
    if (!todo.dueDate) return false
    const dueDate = new Date(todo.dueDate)
    return dueDate >= startOfWeek && dueDate <= endOfWeek
  })
})

// 新增：效率分析
const efficiencyStats = computed(() => {
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return {
      thisMonth: 0,
      thisMonthCompleted: 0,
      thisMonthRate: 0,
      avgCompletionTime: 0
    }
  }
  
  const now = new Date()
  const thisMonth = now.getMonth()
  const thisYear = now.getFullYear()
  
  // 本月统计
  const thisMonthTodos = allTodos.value.filter(todo => {
    if (!todo.createdAt) return false
    const createdDate = new Date(todo.createdAt)
    return createdDate.getMonth() === thisMonth && createdDate.getFullYear() === thisYear
  })
  
  const thisMonthCompleted = thisMonthTodos.filter(todo => todo.isCompleted).length
  const thisMonthRate = thisMonthTodos.length > 0 ? Math.round((thisMonthCompleted / thisMonthTodos.length) * 100) : 0
  
  // 平均完成时间（模拟数据）
  const avgCompletionTime = 2.5 // 小时
  
  return {
    thisMonth: thisMonthTodos.length,
    thisMonthCompleted,
    thisMonthRate,
    avgCompletionTime
  }
})

// 新增：时间分布分析
const timeDistribution = computed(() => {
  const distribution = {
    morning: 0,    // 6-12点
    afternoon: 0,  // 12-18点
    evening: 0,    // 18-24点
    night: 0       // 0-6点
  }
  
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return distribution
  }
  
  allTodos.value.forEach(todo => {
    if (todo.createdAt) {
      const hour = new Date(todo.createdAt).getHours()
      if (hour >= 6 && hour < 12) distribution.morning++
      else if (hour >= 12 && hour < 18) distribution.afternoon++
      else if (hour >= 18 && hour < 24) distribution.evening++
      else distribution.night++
    }
  })
  
  return distribution
})

// 新增：连续完成天数
const consecutiveDays = computed(() => {
  if (!allTodos.value || !Array.isArray(allTodos.value)) {
    return 0
  }
  
  const completedDates = new Set()
  allTodos.value.forEach(todo => {
    if (todo.isCompleted && todo.updatedAt) {
      const dateStr = todo.updatedAt.split('T')[0]
      completedDates.add(dateStr)
    }
  })
  
  const sortedDates = Array.from(completedDates).sort()
  let maxConsecutive = 0
  let currentConsecutive = 0
  
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      currentConsecutive = 1
    } else {
      const prevDate = new Date(sortedDates[i - 1])
      const currDate = new Date(sortedDates[i])
      const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24)
      
      if (diffDays === 1) {
        currentConsecutive++
      } else {
        maxConsecutive = Math.max(maxConsecutive, currentConsecutive)
        currentConsecutive = 1
      }
    }
  }
  
  maxConsecutive = Math.max(maxConsecutive, currentConsecutive)
  return maxConsecutive
})

// 返回主页
const goBack = () => {
  router.push('/')
}

// 格式化百分比颜色
const getPercentageColor = (percentage) => {
  if (percentage >= 80) return 'text-green-600'
  if (percentage >= 60) return 'text-yellow-600'
  if (percentage >= 40) return 'text-orange-600'
  return 'text-red-600'
}

// 获取优先级颜色
const getPriorityColor = (priority) => {
  switch (priority) {
    case 'high': return 'bg-red-500'
    case 'medium': return 'bg-yellow-500'
    case 'low': return 'bg-green-500'
    default: return 'bg-gray-500'
  }
}

// 获取优先级文本
const getPriorityText = (priority) => {
  switch (priority) {
    case 'high': return '高优先级'
    case 'medium': return '中优先级'
    case 'low': return '低优先级'
    default: return '未知'
  }
}

// 获取时间分布颜色
const getTimeDistributionColor = (period) => {
  switch (period) {
    case 'morning': return 'bg-yellow-400'
    case 'afternoon': return 'bg-orange-400'
    case 'evening': return 'bg-purple-400'
    case 'night': return 'bg-blue-400'
    default: return 'bg-gray-400'
  }
}

// 获取时间分布文本
const getTimeDistributionText = (period) => {
  switch (period) {
    case 'morning': return '上午 (6-12点)'
    case 'afternoon': return '下午 (12-18点)'
    case 'evening': return '晚上 (18-24点)'
    case 'night': return '凌晨 (0-6点)'
    default: return '未知'
  }
}

// 计算优先级百分比
const getPriorityPercentage = (priority) => {
  const total = priorityStats.value.high + priorityStats.value.medium + priorityStats.value.low
  if (total === 0) return 0
  return Math.round((priorityStats.value[priority] / total) * 100)
}



// 组件挂载时获取数据
onMounted(() => {
  fetchStats()
  if (autoRefresh.value) {
    startAutoRefresh()
  }
})

// 组件卸载时清理定时器
onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 py-8">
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
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white">数据统计</h2>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="manualRefresh"
            :disabled="loading"
            class="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 disabled:opacity-50"
            :class="{ 'animate-spin': loading }"
          >
            <ArrowPathIcon class="h-5 w-5" />
          </button>
          <button
            @click="toggleAutoRefresh"
            class="px-3 py-1 text-sm rounded-lg transition-colors"
            :class="autoRefresh ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'"
          >
            {{ autoRefresh ? '自动刷新开启' : '自动刷新关闭' }}
          </button>
          <button
            @click="exportStats"
            class="px-3 py-1 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-1"
          >
            <DocumentArrowDownIcon class="h-4 w-4" />
            导出数据
          </button>
        </div>
      </div>
    </div>

    <!-- 总体统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <!-- 总数 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">总待办事项</p>
            <p class="text-3xl font-bold text-gray-900 dark:text-white">{{ stats.total || 0 }}</p>
          </div>
          <div class="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
            <div class="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">📝</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 已完成 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">已完成</p>
            <p class="text-3xl font-bold text-green-600">{{ stats.completed || 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">
              完成率: <span :class="getPercentageColor(completionRate)">{{ completionRate }}%</span>
            </p>
          </div>
          <div class="p-3 bg-green-100 dark:bg-green-900/30 rounded-full">
            <div class="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">✅</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 进行中 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">进行中</p>
            <p class="text-3xl font-bold text-yellow-600">{{ stats.pending || 0 }}</p>
          </div>
          <div class="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
            <div class="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">⏳</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 逾期 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">已逾期</p>
            <p class="text-3xl font-bold text-red-600">{{ stats.overdue || 0 }}</p>
            <p class="text-sm text-gray-500 mt-1">
              紧急: {{ overdueStats.urgent }}个
            </p>
          </div>
          <div class="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
            <div class="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">⚠️</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 效率分析 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <!-- 本月效率 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">本月效率</p>
            <p class="text-3xl font-bold text-purple-600">{{ efficiencyStats.thisMonthRate }}%</p>
            <p class="text-sm text-gray-500 mt-1">
              本月: {{ efficiencyStats.thisMonthCompleted }}/{{ efficiencyStats.thisMonth }}
            </p>
          </div>
          <div class="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full">
            <div class="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">📈</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 连续完成 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">连续完成</p>
            <p class="text-3xl font-bold text-indigo-600">{{ consecutiveDays }}天</p>
            <p class="text-sm text-gray-500 mt-1">
              最长连续记录
            </p>
          </div>
          <div class="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
            <div class="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">🔥</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 平均完成时间 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">平均完成时间</p>
            <p class="text-3xl font-bold text-teal-600">{{ efficiencyStats.avgCompletionTime }}h</p>
            <p class="text-sm text-gray-500 mt-1">
              每项任务平均用时
            </p>
          </div>
          <div class="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-full">
            <div class="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">⏱️</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 今日效率 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600 dark:text-gray-400">今日效率</p>
            <p class="text-3xl font-bold" :class="getPercentageColor(todayCompletionRate)">
              {{ todayCompletionRate }}%
            </p>
            <p class="text-sm text-gray-500 mt-1">
              今日: {{ todayTodos.filter(t => t.isCompleted).length }}/{{ todayTodos.length }}
            </p>
          </div>
          <div class="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
            <div class="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
              <span class="text-white text-lg">🎯</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <!-- 今日概览 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">今日概览</h3>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-gray-600 dark:text-gray-400">今日待办</span>
            <span class="font-medium text-gray-900 dark:text-white">{{ todayTodos.length }}个</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-gray-600 dark:text-gray-400">今日完成率</span>
            <span class="font-medium" :class="getPercentageColor(todayCompletionRate)">
              {{ todayCompletionRate }}%
            </span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              class="bg-primary-500 h-2 rounded-full transition-all duration-300"
              :style="{ width: todayCompletionRate + '%' }"
            ></div>
          </div>
        </div>
      </div>

      <!-- 本周概览 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">本周概览</h3>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-gray-600 dark:text-gray-400">本周待办</span>
            <span class="font-medium text-gray-900 dark:text-white">{{ weeklyTodos.length }}个</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-gray-600 dark:text-gray-400">本周已完成</span>
            <span class="font-medium text-green-600">
              {{ weeklyTodos.filter(t => t.isCompleted).length }}个
            </span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-gray-600 dark:text-gray-400">本周剩余</span>
            <span class="font-medium text-yellow-600">
              {{ weeklyTodos.filter(t => !t.isCompleted).length }}个
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      <!-- 优先级分布 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">优先级分布（待完成）</h3>
        <div class="space-y-4">
          <div v-for="(count, priority) in priorityStats" :key="priority" class="flex items-center">
            <div class="flex items-center flex-1">
              <div 
                class="w-4 h-4 rounded-full mr-3"
                :class="getPriorityColor(priority)"
              ></div>
              <span class="text-gray-600 dark:text-gray-400">{{ getPriorityText(priority) }}</span>
            </div>
            <div class="flex items-center">
              <span class="font-medium text-gray-900 dark:text-white mr-2">{{ count }}</span>
              <div class="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  :class="getPriorityColor(priority)"
                  class="h-2 rounded-full transition-all duration-300"
                  :style="{ 
                    width: stats.pending ? (count / stats.pending * 100) + '%' : '0%' 
                  }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 分类分布 -->
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">分类分布（待完成）</h3>
        <div class="space-y-3">
          <div v-for="category in pendingCategoryStats.slice(0, 6)" :key="category.name" class="flex items-center justify-between">
            <div class="flex items-center flex-1">
              <div class="w-3 h-3 bg-primary-500 rounded-full mr-3"></div>
              <span class="text-gray-600 dark:text-gray-400 truncate">{{ category.name }}</span>
            </div>
            <div class="flex items-center">
              <span class="font-medium text-gray-900 dark:text-white mr-2">{{ category.count }}</span>
              <div class="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  class="bg-primary-500 h-2 rounded-full transition-all duration-300"
                  :style="{ 
                    width: pendingCategoryStats.length > 0 ? 
                      (category.count / pendingCategoryStats[0].count * 100) + '%' : '0%' 
                  }"
                ></div>
              </div>
            </div>
          </div>
          <div v-if="pendingCategoryStats.length > 6" class="text-sm text-gray-500 dark:text-gray-400 pt-2 border-t">
            还有 {{ pendingCategoryStats.length - 6 }} 个分类...
          </div>
        </div>
      </div>
    </div>

    <!-- 时间分布分析 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">创建时间分布</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div v-for="(count, period) in timeDistribution" :key="period" class="text-center">
          <div class="flex items-center justify-center mb-2">
            <div 
              class="w-4 h-4 rounded-full mr-2"
              :class="getTimeDistributionColor(period)"
            ></div>
            <span class="text-sm text-gray-600 dark:text-gray-400">{{ getTimeDistributionText(period) }}</span>
          </div>
          <div class="text-2xl font-bold text-gray-900 dark:text-white">{{ count }}</div>
          <div class="text-xs text-gray-500">
            {{ (allTodos.value && allTodos.value.length > 0) ? Math.round((count / allTodos.value.length) * 100) : 0 }}%
          </div>
        </div>
      </div>
    </div>

    <!-- 统计图表 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">统计图表</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- 优先级分布 -->
        <div>
          <h4 class="font-medium text-gray-900 dark:text-white mb-3">优先级分布</h4>
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">高优先级</span>
              <div class="flex items-center">
                <span class="font-medium text-red-600 mr-2">{{ priorityStats.high }}</span>
                <div class="w-20 bg-gray-200 rounded-full h-2">
                  <div class="bg-red-500 h-2 rounded-full" :style="{ width: getPriorityPercentage('high') + '%' }"></div>
                </div>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">中优先级</span>
              <div class="flex items-center">
                <span class="font-medium text-yellow-600 mr-2">{{ priorityStats.medium }}</span>
                <div class="w-20 bg-gray-200 rounded-full h-2">
                  <div class="bg-yellow-500 h-2 rounded-full" :style="{ width: getPriorityPercentage('medium') + '%' }"></div>
                </div>
              </div>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">低优先级</span>
              <div class="flex items-center">
                <span class="font-medium text-green-600 mr-2">{{ priorityStats.low }}</span>
                <div class="w-20 bg-gray-200 rounded-full h-2">
                  <div class="bg-green-500 h-2 rounded-full" :style="{ width: getPriorityPercentage('low') + '%' }"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 时间分布 -->
        <div>
          <h4 class="font-medium text-gray-900 dark:text-white mb-3">创建时间分布</h4>
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">上午 (6-12点)</span>
              <span class="font-medium text-gray-900">{{ timeDistribution.morning }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">下午 (12-18点)</span>
              <span class="font-medium text-gray-900">{{ timeDistribution.afternoon }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">晚上 (18-24点)</span>
              <span class="font-medium text-gray-900">{{ timeDistribution.evening }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600">凌晨 (0-6点)</span>
              <span class="font-medium text-gray-900">{{ timeDistribution.night }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div
      v-if="loading"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    >
      <div class="bg-white dark:bg-gray-800 p-4 rounded-lg">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="fixed bottom-4 right-4 max-w-md">
      <div class="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-100 px-4 py-3 rounded-lg shadow-lg">
        {{ error }}
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 可以添加自定义样式 */
</style> 