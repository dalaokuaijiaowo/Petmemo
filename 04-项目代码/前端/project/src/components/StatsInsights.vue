<template>
  <div class="stats-insights">
    <!-- 智能洞察 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <span class="mr-2">💡</span>
        智能洞察
      </h3>
      <div class="space-y-4">
        <div v-for="insight in insights" :key="insight.id" class="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div class="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" :class="insight.iconBg">
            <span class="text-white text-sm">{{ insight.icon }}</span>
          </div>
          <div class="flex-1">
            <h4 class="font-medium text-gray-900 dark:text-white">{{ insight.title }}</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400 mt-1">{{ insight.description }}</p>
            <div v-if="insight.suggestion" class="mt-2 text-sm text-blue-600 dark:text-blue-400">
              💡 建议: {{ insight.suggestion }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 成就徽章 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <span class="mr-2">🏆</span>
        成就徽章
      </h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div v-for="badge in badges" :key="badge.id" class="text-center">
          <div class="relative w-16 h-16 mx-auto mb-2">
            <div class="w-full h-full rounded-full flex items-center justify-center text-2xl" :class="badge.achieved ? badge.bgColor : 'bg-gray-200 dark:bg-gray-600'">
              {{ badge.icon }}
            </div>
            <div v-if="badge.achieved" class="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
              <span class="text-white text-xs">✓</span>
            </div>
          </div>
          <div class="text-sm font-medium text-gray-900 dark:text-white">{{ badge.name }}</div>
          <div class="text-xs text-gray-500">{{ badge.description }}</div>
        </div>
      </div>
    </div>

    <!-- 效率分析 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <span class="mr-2">📊</span>
        效率分析
      </h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- 最佳工作时间 -->
        <div>
          <h4 class="font-medium text-gray-900 dark:text-white mb-3">最佳工作时间</h4>
          <div class="space-y-2">
            <div v-for="period in bestWorkPeriods" :key="period.period" class="flex items-center justify-between">
              <span class="text-sm text-gray-600 dark:text-gray-400">{{ period.label }}</span>
              <div class="flex items-center">
                <div class="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mr-2">
                  <div class="bg-blue-500 h-2 rounded-full transition-all duration-300" :style="{ width: period.percentage + '%' }"></div>
                </div>
                <span class="text-sm font-medium text-gray-900 dark:text-white">{{ period.percentage }}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 健康度评分 -->
        <div>
          <h4 class="font-medium text-gray-900 dark:text-white mb-3">健康度评分</h4>
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600 dark:text-gray-400">逾期率</span>
              <span class="text-sm font-medium" :class="overdueRate > 20 ? 'text-red-600' : 'text-green-600'">
                {{ overdueRate }}%
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600 dark:text-gray-400">高优先级占比</span>
              <span class="text-sm font-medium" :class="highPriorityRate > 30 ? 'text-orange-600' : 'text-green-600'">
                {{ highPriorityRate }}%
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm text-gray-600 dark:text-gray-400">健康度评分</span>
              <div class="flex items-center">
                <div class="w-20 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mr-2">
                  <div class="bg-green-500 h-2 rounded-full transition-all duration-300" :style="{ width: healthScore + '%' }"></div>
                </div>
                <span class="text-sm font-medium" :class="getHealthScoreColor(healthScore)">
                  {{ healthScore }}/100
                </span>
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
  stats: {
    type: Object,
    default: () => ({})
  },
  allTodos: {
    type: Array,
    default: () => []
  },
  efficiencyStats: {
    type: Object,
    default: () => ({})
  },
  timeDistribution: {
    type: Object,
    default: () => ({})
  },
  overdueStats: {
    type: Object,
    default: () => ({})
  },
  priorityStats: {
    type: Object,
    default: () => ({})
  }
})

// 智能洞察
const insights = computed(() => {
  const insights = []
  
  // 完成率洞察
  const completionRate = props.stats.total > 0 ? Math.round((props.stats.completed / props.stats.total) * 100) : 0
  if (completionRate < 50) {
    insights.push({
      id: 'completion-rate',
      icon: '📉',
      iconBg: 'bg-red-500',
      title: '完成率偏低',
      description: `当前完成率为 ${completionRate}%，建议提高任务完成效率。`,
      suggestion: '尝试将大任务拆分为小任务，设定更具体的目标。'
    })
  } else if (completionRate > 80) {
    insights.push({
      id: 'completion-rate',
      icon: '📈',
      iconBg: 'bg-green-500',
      title: '完成率优秀',
      description: `完成率达到 ${completionRate}%，继续保持！`,
      suggestion: '可以适当增加任务难度，挑战自己。'
    })
  }
  
  // 逾期洞察
  if (props.overdueStats.total > 0) {
    insights.push({
      id: 'overdue',
      icon: '⚠️',
      iconBg: 'bg-orange-500',
      title: '存在逾期任务',
      description: `有 ${props.overdueStats.total} 个任务已逾期，其中 ${props.overdueStats.urgent} 个为高优先级。`,
      suggestion: '优先处理高优先级逾期任务，重新评估其他逾期任务的截止时间。'
    })
  }
  
  return insights
})

// 成就徽章
const badges = computed(() => {
  const badges = []
  
  // 完成率徽章
  const completionRate = props.stats.total > 0 ? Math.round((props.stats.completed / props.stats.total) * 100) : 0
  badges.push({
    id: 'completion-80',
    name: '高效达人',
    description: '完成率≥80%',
    icon: '🎯',
    bgColor: 'bg-green-500',
    achieved: completionRate >= 80
  })
  
  badges.push({
    id: 'completion-60',
    name: '稳步前进',
    description: '完成率≥60%',
    icon: '📈',
    bgColor: 'bg-blue-500',
    achieved: completionRate >= 60
  })
  
  // 连续完成徽章
  const consecutiveDays = props.efficiencyStats.consecutiveDays || 0
  badges.push({
    id: 'consecutive-7',
    name: '坚持一周',
    description: '连续7天完成',
    icon: '🔥',
    bgColor: 'bg-orange-500',
    achieved: consecutiveDays >= 7
  })
  
  // 无逾期徽章
  badges.push({
    id: 'no-overdue',
    name: '守时达人',
    description: '无逾期任务',
    icon: '⏰',
    bgColor: 'bg-green-500',
    achieved: props.overdueStats.total === 0
  })
  
  return badges
})

// 最佳工作时间
const bestWorkPeriods = computed(() => {
  if (!props.timeDistribution || typeof props.timeDistribution !== 'object') {
    return []
  }
  
  const total = Object.values(props.timeDistribution).reduce((sum, count) => sum + count, 0)
  if (total === 0) return []
  
  return Object.entries(props.timeDistribution).map(([period, count]) => ({
    period,
    label: getTimeDistributionText(period),
    percentage: Math.round((count / total) * 100)
  })).sort((a, b) => b.percentage - a.percentage)
})

// 健康度指标
const overdueRate = computed(() => {
  if (!props.stats || !props.stats.total || !props.overdueStats || !props.overdueStats.total) return 0
  return Math.round((props.overdueStats.total / props.stats.total) * 100)
})

const highPriorityRate = computed(() => {
  if (!props.priorityStats || typeof props.priorityStats !== 'object') return 0
  const totalPending = Object.values(props.priorityStats).reduce((sum, count) => sum + count, 0)
  if (totalPending === 0) return 0
  return Math.round((props.priorityStats.high / totalPending) * 100)
})

const healthScore = computed(() => {
  let score = 100
  
  // 逾期率扣分
  score -= overdueRate.value * 2
  
  // 高优先级占比扣分
  if (highPriorityRate.value > 30) {
    score -= (highPriorityRate.value - 30) * 0.5
  }
  
  return Math.max(0, Math.round(score))
})

// 工具函数
const getTimeDistributionText = (period) => {
  switch (period) {
    case 'morning': return '上午 (6-12点)'
    case 'afternoon': return '下午 (12-18点)'
    case 'evening': return '晚上 (18-24点)'
    case 'night': return '凌晨 (0-6点)'
    default: return '未知'
  }
}

const getHealthScoreColor = (score) => {
  if (score >= 80) return 'text-green-600'
  if (score >= 60) return 'text-yellow-600'
  if (score >= 40) return 'text-orange-600'
  return 'text-red-600'
}
</script>

<style scoped>
.stats-insights {
  /* 可以添加自定义样式 */
}
</style>
