<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ChevronLeftIcon, ChevronRightIcon, ArrowLeftIcon } from '@heroicons/vue/24/outline'
import { useRouter } from 'vue-router'
import { API_BASE_URL } from '../services/config.js'
import authService from '../services/authService.js'

const router = useRouter()

// 状态
const todos = ref([])
const loading = ref(false)
const error = ref(null)
const selectedDate = ref(null)
const currentDate = ref(new Date())

// 获取当前月份的待办事项
const fetchTodos = async () => {
  try {
    loading.value = true
    error.value = null
    
    // 获取当前月份的开始和结束日期
    const year = currentDate.value.getFullYear()
    const month = currentDate.value.getMonth()
    const start = new Date(year, month, 1).toISOString().split('T')[0]
    const end = new Date(year, month + 1, 0).toISOString().split('T')[0]
    
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo/range?start=${start}&end=${end}`)
    if (response.ok) {
      const data = await response.json()
      todos.value = data
    } else {
      // 如果范围查询失败，尝试获取所有待办事项
      const fallbackResponse = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo`)
      if (fallbackResponse.ok) {
        const allTodos = await fallbackResponse.json()
        // 客户端过滤当前月份的待办事项
        todos.value = allTodos.filter(todo => {
          if (!todo.dueDate) return false
          const todoDate = new Date(todo.dueDate)
          return todoDate.getFullYear() === year && todoDate.getMonth() === month
        })
      }
    }
  } catch (err) {
    error.value = err.message
    console.error('获取待办事项失败:', err)
  } finally {
    loading.value = false
  }
}

// 日历数据
const calendarData = computed(() => {
  const year = currentDate.value.getFullYear()
  const month = currentDate.value.getMonth()
  
  // 当前月第一天
  const firstDay = new Date(year, month, 1)
  // 当前月最后一天
  const lastDay = new Date(year, month + 1, 0)
  // 第一天是星期几（0=星期日）
  const startWeekday = firstDay.getDay()
  // 当前月有多少天
  const daysInMonth = lastDay.getDate()
  
  // 构建日历格子
  const days = []
  
  // 上个月的日期填充
  const prevMonth = new Date(year, month - 1, 0)
  for (let i = startWeekday - 1; i >= 0; i--) {
    days.push({
      date: prevMonth.getDate() - i,
      isCurrentMonth: false,
      isToday: false,
      fullDate: new Date(year, month - 1, prevMonth.getDate() - i)
    })
  }
  
  // 当前月的日期
  const today = new Date()
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    days.push({
      date: day,
      isCurrentMonth: true,
      isToday: date.toDateString() === today.toDateString(),
      fullDate: date
    })
  }
  
  // 下个月的日期填充（补充到42个格子）
  const remaining = 42 - days.length
  for (let day = 1; day <= remaining; day++) {
    days.push({
      date: day,
      isCurrentMonth: false,
      isToday: false,
      fullDate: new Date(year, month + 1, day)
    })
  }
  
  return days
})

// 获取指定日期的待办事项
const getTodosForDate = (date) => {
  // 取出年月日
  const y = date.getFullYear()
  const m = date.getMonth()
  const d = date.getDate()
  return todos.value.filter(todo => {
    if (!todo.dueDate) return false
    const due = new Date(todo.dueDate)
    return due.getFullYear() === y && due.getMonth() === m && due.getDate() === d
  })
}

// 获取日期的待办事项数量
const getTodoCountForDate = (date) => {
  return getTodosForDate(date).length
}

// 检查日期是否有逾期待办事项
const hasOverdueTodos = (date) => {
  const dateTodos = getTodosForDate(date)
  const now = new Date()
  return dateTodos.some(todo => {
    if (todo.isCompleted) return false
    const dueDate = new Date(todo.dueDate)
    if (todo.dueTime) {
      const [hours, minutes] = todo.dueTime.split(':')
      dueDate.setHours(parseInt(hours), parseInt(minutes))
    }
    return now > dueDate
  })
}

// 获取日期的优先级标记
const getDatePriority = (date) => {
  const dateTodos = getTodosForDate(date).filter(todo => !todo.isCompleted)
  if (dateTodos.length === 0) return null
  
  const hasHigh = dateTodos.some(todo => todo.priority === 'high')
  const hasMedium = dateTodos.some(todo => todo.priority === 'medium')
  
  if (hasHigh) return 'high'
  if (hasMedium) return 'medium'
  return 'low'
}

// 月份导航
const previousMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() - 1, 1)
}

const nextMonth = () => {
  currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + 1, 1)
}

const goToToday = () => {
  currentDate.value = new Date()
}

// 点击日期
const selectDate = (day) => {
  if (!day.isCurrentMonth) return
  selectedDate.value = day.fullDate
}

// 关闭详情面板
const closeDetails = () => {
  selectedDate.value = null
}

// 返回待办事项列表
const goBack = () => {
  router.push('/')
}

// 获取选中日期的待办事项
const selectedDateTodos = computed(() => {
  if (!selectedDate.value) return []
  return getTodosForDate(selectedDate.value)
})

// 格式化月份年份
const formatMonthYear = computed(() => {
  return currentDate.value.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })
})

// 格式化选中日期
const formatSelectedDate = computed(() => {
  if (!selectedDate.value) return ''
  return selectedDate.value.toLocaleDateString('zh-CN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    weekday: 'long'
  })
})

// 获取优先级颜色
const getPriorityColor = (priority) => {
  switch (priority) {
    case 'high': return 'text-red-600 bg-red-50'
    case 'medium': return 'text-yellow-600 bg-yellow-50'
    case 'low': return 'text-green-600 bg-green-50'
    default: return 'text-gray-600 bg-gray-50'
  }
}

// 获取优先级文本
const getPriorityText = (priority) => {
  switch (priority) {
    case 'high': return '高'
    case 'medium': return '中'
    case 'low': return '低'
    default: return '中'
  }
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  return time
}

// 监听当前日期变化
watch(currentDate, () => {
  fetchTodos()
})

// 组件挂载时获取数据
onMounted(() => {
  fetchTodos()
})
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 py-8">
    <!-- 头部 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <div class="flex justify-between items-center">
        <div class="flex items-center gap-4">
          <button
            @click="goBack"
            class="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <ArrowLeftIcon class="h-6 w-6" />
          </button>
          <h2 class="text-2xl font-bold text-gray-900 dark:text-white">待办日历</h2>
        </div>
        <button
          @click="goToToday"
          class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          今天
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- 日历 -->
      <div class="lg:col-span-2">
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <!-- 月份导航 -->
          <div class="flex justify-between items-center mb-6">
            <button
              @click="previousMonth"
              class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <ChevronLeftIcon class="h-6 w-6" />
            </button>
            <h3 class="text-xl font-semibold text-gray-900 dark:text-white">
              {{ formatMonthYear }}
            </h3>
            <button
              @click="nextMonth"
              class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <ChevronRightIcon class="h-6 w-6" />
            </button>
          </div>

          <!-- 星期标题 -->
          <div class="grid grid-cols-7 gap-1 mb-2">
            <div
              v-for="day in ['日', '一', '二', '三', '四', '五', '六']"
              :key="day"
              class="p-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400"
            >
              {{ day }}
            </div>
          </div>

          <!-- 日历格子 -->
          <div class="grid grid-cols-7 gap-1">
            <div
              v-for="day in calendarData"
              :key="day.fullDate.toISOString()"
              @click="selectDate(day)"
              class="relative min-h-[80px] p-2 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer transition-colors"
              :class="{
                'bg-primary-50 border-primary-200 dark:bg-primary-900/20': day.isToday,
                'hover:bg-gray-50 dark:hover:bg-gray-700': day.isCurrentMonth && !day.isToday,
                'text-gray-400 dark:text-gray-600': !day.isCurrentMonth,
                'bg-blue-50 border-blue-200 dark:bg-blue-900/20': selectedDate && day.fullDate.toDateString() === selectedDate.toDateString()
              }"
            >
              <!-- 日期数字 -->
              <div
                class="text-sm font-medium"
                :class="{
                  'text-primary-600 dark:text-primary-400': day.isToday,
                  'text-gray-900 dark:text-white': day.isCurrentMonth && !day.isToday,
                  'text-gray-400 dark:text-gray-600': !day.isCurrentMonth
                }"
              >
                {{ day.date }}
              </div>

              <!-- 待办事项指示器 -->
              <div v-if="day.isCurrentMonth" class="mt-1 space-y-1">
                <!-- 待办数量 -->
                <div v-if="getTodoCountForDate(day.fullDate) > 0" class="flex items-center gap-1">
                  <div
                    class="w-2 h-2 rounded-full"
                    :class="{
                      'bg-red-500': hasOverdueTodos(day.fullDate),
                      'bg-red-400': !hasOverdueTodos(day.fullDate) && getDatePriority(day.fullDate) === 'high',
                      'bg-yellow-400': !hasOverdueTodos(day.fullDate) && getDatePriority(day.fullDate) === 'medium',
                      'bg-green-400': !hasOverdueTodos(day.fullDate) && getDatePriority(day.fullDate) === 'low',
                      'bg-gray-400': !hasOverdueTodos(day.fullDate) && !getDatePriority(day.fullDate)
                    }"
                  ></div>
                  <span class="text-xs text-gray-600 dark:text-gray-400">
                    {{ getTodoCountForDate(day.fullDate) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 详情面板 -->
      <div class="lg:col-span-1">
        <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 sticky top-4">
          <div v-if="selectedDate">
            <div class="flex justify-between items-start mb-4">
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
                {{ formatSelectedDate }}
              </h3>
              <button
                @click="closeDetails"
                class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ×
              </button>
            </div>

            <div v-if="selectedDateTodos.length === 0" class="text-gray-500 dark:text-gray-400">
              这一天没有待办事项
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="todo in selectedDateTodos"
                :key="todo._id"
                class="p-3 border border-gray-200 dark:border-gray-700 rounded-lg"
                :class="{ 'bg-red-50 dark:bg-red-900/20': !todo.isCompleted && new Date() > new Date(todo.dueDate + (todo.dueTime ? `T${todo.dueTime}` : '')) }"
              >
                <div class="flex items-start gap-2 mb-2">
                  <div
                    class="w-4 h-4 rounded-full border-2 mt-0.5"
                    :class="{
                      'bg-primary-500 border-primary-500': todo.isCompleted,
                      'border-gray-300 dark:border-gray-600': !todo.isCompleted
                    }"
                  ></div>
                  <div class="flex-1 min-w-0">
                    <div
                      class="font-medium"
                      :class="{ 'line-through text-gray-500 dark:text-gray-400': todo.isCompleted }"
                    >
                      {{ todo.value }}
                    </div>
                  </div>
                </div>

                <div class="ml-6 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <div v-if="todo.dueTime" class="flex items-center gap-2">
                    <span>⏰</span>
                    <span>{{ formatTime(todo.dueTime) }}</span>
                  </div>
                  <div v-if="todo.category" class="flex items-center gap-2">
                    <span>🏷️</span>
                    <span>{{ todo.category }}</span>
                  </div>
                  <div v-if="todo.priority" class="flex items-center gap-2">
                    <span>📌</span>
                    <span
                      class="px-2 py-0.5 text-xs rounded-full"
                      :class="getPriorityColor(todo.priority)"
                    >
                      {{ getPriorityText(todo.priority) }}优先级
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-else class="text-center text-gray-500 dark:text-gray-400">
            <div class="text-lg mb-2">📅</div>
            <div>点击日历上的日期查看待办事项</div>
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
.calendar-day {
  @apply min-h-[80px];
}
</style> 