<template>
  <div class="stats-charts">
    <!-- 优先级分布饼图 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">优先级分布饼图</h3>
      <div class="flex items-center justify-center">
        <div class="relative w-48 h-48">
          <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#e5e7eb"
              stroke-width="8"
            />
            <circle
              v-for="(slice, index) in prioritySlices"
              :key="index"
              cx="50"
              cy="50"
              r="40"
              fill="none"
              :stroke="slice.color"
              stroke-width="8"
              :stroke-dasharray="slice.dasharray"
              :stroke-dashoffset="slice.dashoffset"
              class="transition-all duration-1000"
            />
          </svg>
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="text-center">
              <div class="text-2xl font-bold text-gray-900 dark:text-white">
                {{ totalPriority }}
              </div>
              <div class="text-sm text-gray-500">总任务</div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex justify-center mt-4 space-x-4">
        <div v-for="(slice, index) in prioritySlices" :key="index" class="flex items-center">
          <div class="w-3 h-3 rounded-full mr-2" :style="{ backgroundColor: slice.color }"></div>
          <span class="text-sm text-gray-600 dark:text-gray-400">
            {{ getPriorityText(slice.priority) }}: {{ slice.count }}
          </span>
        </div>
      </div>
    </div>

    <!-- 完成趋势柱状图 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">近7天完成趋势</h3>
      <div class="h-64 flex items-end justify-between space-x-2">
        <div v-for="day in recentTrend" :key="day.date" class="flex-1 flex flex-col items-center">
          <div class="relative w-full">
            <div class="bg-blue-100 dark:bg-blue-900/30 rounded-t w-full mb-1" :style="{ height: getBarHeight(day.created) }">
              <div class="bg-blue-500 rounded-t w-full transition-all duration-500" :style="{ height: '100%' }"></div>
            </div>
            <div class="bg-green-100 dark:bg-green-900/30 rounded-t w-full" :style="{ height: getBarHeight(day.completed) }">
              <div class="bg-green-500 rounded-t w-full transition-all duration-500" :style="{ height: '100%' }"></div>
            </div>
          </div>
          <div class="text-xs text-gray-500 mt-2 text-center">
            <div>{{ day.date }}日</div>
            <div class="text-blue-600">新增{{ day.created }}</div>
            <div class="text-green-600">完成{{ day.completed }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 时间分布雷达图 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">创建时间分布</h3>
      <div class="flex justify-center">
        <div class="relative w-64 h-64">
          <svg class="w-full h-full" viewBox="0 0 200 200">
            <!-- 背景网格 -->
            <g v-for="i in 4" :key="i">
              <circle
                cx="100"
                cy="100"
                :r="i * 30"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="1"
                opacity="0.3"
              />
            </g>
            
            <!-- 时间轴标签 -->
            <text x="100" y="20" text-anchor="middle" class="text-xs fill-gray-500">上午</text>
            <text x="180" y="100" text-anchor="middle" class="text-xs fill-gray-500">下午</text>
            <text x="100" y="180" text-anchor="middle" class="text-xs fill-gray-500">晚上</text>
            <text x="20" y="100" text-anchor="middle" class="text-xs fill-gray-500">凌晨</text>
            
            <!-- 数据点 -->
            <circle
              v-for="(point, index) in timeDistributionPoints"
              :key="index"
              :cx="point.x"
              :cy="point.y"
              :r="point.radius"
              :fill="point.color"
              opacity="0.7"
              class="transition-all duration-500"
            />
            
            <!-- 连接线 -->
            <polygon
              :points="timeDistributionPolygon"
              fill="none"
              stroke="#3b82f6"
              stroke-width="2"
              opacity="0.5"
              class="transition-all duration-500"
            />
          </svg>
        </div>
      </div>
      <div class="flex justify-center mt-4 space-x-4">
        <div v-for="(period, key) in timeDistribution" :key="key" class="flex items-center">
          <div class="w-3 h-3 rounded-full mr-2" :class="getTimeDistributionColor(period.key)"></div>
          <span class="text-sm text-gray-600 dark:text-gray-400">
            {{ getTimeDistributionText(period.key) }}: {{ period.count }}
          </span>
        </div>
      </div>
    </div>

    <!-- 效率指标仪表盘 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">效率指标仪表盘</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- 完成率仪表盘 -->
        <div class="text-center">
          <div class="relative w-32 h-32 mx-auto">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="8"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                :stroke="getCompletionRateColor(completionRate)"
                stroke-width="8"
                :stroke-dasharray="251.2"
                :stroke-dashoffset="251.2 - (completionRate / 100) * 251.2"
                class="transition-all duration-1000"
              />
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="text-center">
                <div class="text-xl font-bold" :class="getCompletionRateColor(completionRate)">
                  {{ completionRate }}%
                </div>
                <div class="text-xs text-gray-500">完成率</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 连续天数仪表盘 -->
        <div class="text-center">
          <div class="relative w-32 h-32 mx-auto">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="8"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#8b5cf6"
                stroke-width="8"
                :stroke-dasharray="251.2"
                :stroke-dashoffset="251.2 - Math.min((consecutiveDays / 30) * 251.2, 251.2)"
                class="transition-all duration-1000"
              />
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="text-center">
                <div class="text-xl font-bold text-purple-600">
                  {{ consecutiveDays }}
                </div>
                <div class="text-xs text-gray-500">连续天数</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 平均时间仪表盘 -->
        <div class="text-center">
          <div class="relative w-32 h-32 mx-auto">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#e5e7eb"
                stroke-width="8"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="#06b6d4"
                stroke-width="8"
                :stroke-dasharray="251.2"
                :stroke-dashoffset="251.2 - Math.min((efficiencyStats.avgCompletionTime / 8) * 251.2, 251.2)"
                class="transition-all duration-1000"
              />
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="text-center">
                <div class="text-xl font-bold text-teal-600">
                  {{ efficiencyStats.avgCompletionTime }}h
                </div>
                <div class="text-xs text-gray-500">平均时间</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  priorityStats: {
    type: Object,
    default: () => ({})
  },
  recentTrend: {
    type: Array,
    default: () => []
  },
  timeDistribution: {
    type: Object,
    default: () => ({})
  },
  completionRate: {
    type: Number,
    default: 0
  },
  consecutiveDays: {
    type: Number,
    default: 0
  },
  efficiencyStats: {
    type: Object,
    default: () => ({})
  }
})

// 优先级饼图数据
const prioritySlices = computed(() => {
  const colors = ['#ef4444', '#f59e0b', '#10b981']
  const priorities = ['high', 'medium', 'low']
  let currentOffset = 0
  
  if (!props.priorityStats || typeof props.priorityStats !== 'object') {
    return priorities.map((priority, index) => ({
      priority,
      count: 0,
      color: colors[index],
      dasharray: 0,
      dashoffset: 251.2
    }))
  }
  
  const total = Object.values(props.priorityStats).reduce((sum, count) => sum + count, 0)
  
  return priorities.map((priority, index) => {
    const count = props.priorityStats[priority] || 0
    const percentage = total > 0 ? count / total : 0
    const dasharray = 251.2 * percentage
    const dashoffset = 251.2 - currentOffset
    currentOffset += dasharray
    
    return {
      priority,
      count,
      color: colors[index],
      dasharray,
      dashoffset
    }
  })
})

const totalPriority = computed(() => {
  if (!props.priorityStats || typeof props.priorityStats !== 'object') {
    return 0
  }
  return Object.values(props.priorityStats).reduce((sum, count) => sum + count, 0)
})

// 柱状图高度计算
const getBarHeight = (value) => {
  if (!props.recentTrend || !Array.isArray(props.recentTrend) || props.recentTrend.length === 0) {
    return '0%'
  }
  const maxValue = Math.max(...props.recentTrend.map(day => Math.max(day.created, day.completed)))
  return maxValue > 0 ? `${(value / maxValue) * 100}%` : '0%'
}

// 时间分布雷达图数据
const timeDistributionPoints = computed(() => {
  const centerX = 100
  const centerY = 100
  const radius = 60
  const periods = [
    { key: 'morning', angle: -90, color: '#fbbf24' },
    { key: 'afternoon', angle: 0, color: '#fb923c' },
    { key: 'evening', angle: 90, color: '#a855f7' },
    { key: 'night', angle: 180, color: '#3b82f6' }
  ]
  
  if (!props.timeDistribution || typeof props.timeDistribution !== 'object') {
    return periods.map(period => ({
      x: centerX + Math.cos((period.angle * Math.PI) / 180) * radius,
      y: centerY + Math.sin((period.angle * Math.PI) / 180) * radius,
      radius: 5,
      color: period.color,
      count: 0
    }))
  }
  
  const maxCount = Math.max(...Object.values(props.timeDistribution))
  
  return periods.map(period => {
    const count = props.timeDistribution[period.key] || 0
    const pointRadius = maxCount > 0 ? (count / maxCount) * 20 + 5 : 5
    const x = centerX + Math.cos((period.angle * Math.PI) / 180) * radius
    const y = centerY + Math.sin((period.angle * Math.PI) / 180) * radius
    
    return {
      x,
      y,
      radius: pointRadius,
      color: period.color,
      count
    }
  })
})

const timeDistributionPolygon = computed(() => {
  return timeDistributionPoints.value.map(point => `${point.x},${point.y}`).join(' ')
})

// 时间分布数据格式化
const timeDistribution = computed(() => {
  if (!props.timeDistribution || typeof props.timeDistribution !== 'object') {
    return []
  }
  return Object.entries(props.timeDistribution).map(([key, count]) => ({
    key,
    count
  }))
})

// 工具函数
const getPriorityText = (priority) => {
  switch (priority) {
    case 'high': return '高优先级'
    case 'medium': return '中优先级'
    case 'low': return '低优先级'
    default: return '未知'
  }
}

const getTimeDistributionColor = (period) => {
  switch (period) {
    case 'morning': return 'bg-yellow-400'
    case 'afternoon': return 'bg-orange-400'
    case 'evening': return 'bg-purple-400'
    case 'night': return 'bg-blue-400'
    default: return 'bg-gray-400'
  }
}

const getTimeDistributionText = (period) => {
  switch (period) {
    case 'morning': return '上午'
    case 'afternoon': return '下午'
    case 'evening': return '晚上'
    case 'night': return '凌晨'
    default: return '未知'
  }
}

const getCompletionRateColor = (rate) => {
  if (rate >= 80) return 'text-green-600'
  if (rate >= 60) return 'text-yellow-600'
  if (rate >= 40) return 'text-orange-600'
  return 'text-red-600'
}
</script>

<style scoped>
.stats-charts {
  /* 可以添加自定义样式 */
}
</style>
