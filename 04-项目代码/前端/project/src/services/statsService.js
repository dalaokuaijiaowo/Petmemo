import { API_BASE_URL } from './config.js'
import authService from './authService.js'

class StatsService {
  // 获取基础统计信息
  async getBasicStats() {
    try {
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/stats`)
      if (response.ok) {
        const data = await response.json()
        return data.success ? data.data : {}
      }
      throw new Error('获取统计信息失败')
    } catch (error) {
      console.error('获取基础统计失败:', error)
      throw error
    }
  }

  // 获取今日待办事项
  async getTodayTodos() {
    try {
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo/today`)
      if (response.ok) {
        const data = await response.json()
        return data.success ? data.data : []
      }
      throw new Error('获取今日待办失败')
    } catch (error) {
      console.error('获取今日待办失败:', error)
      throw error
    }
  }

  // 获取所有待办事项
  async getAllTodos() {
    try {
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo`)
      if (response.ok) {
        const data = await response.json()
        return data.success ? data.data : []
      }
      throw new Error('获取所有待办失败')
    } catch (error) {
      console.error('获取所有待办失败:', error)
      throw error
    }
  }

  // 计算效率指标
  calculateEfficiencyMetrics(todos) {
    const now = new Date()
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()
    
    // 本月统计
    const thisMonthTodos = todos.filter(todo => {
      if (!todo.createdAt) return false
      const createdDate = new Date(todo.createdAt)
      return createdDate.getMonth() === thisMonth && createdDate.getFullYear() === thisYear
    })
    
    const thisMonthCompleted = thisMonthTodos.filter(todo => todo.isCompleted).length
    const thisMonthRate = thisMonthTodos.length > 0 ? Math.round((thisMonthCompleted / thisMonthTodos.length) * 100) : 0
    
    // 计算平均完成时间（基于创建时间和完成时间的差值）
    const completedTodos = todos.filter(todo => todo.isCompleted && todo.createdAt && todo.updatedAt)
    let totalCompletionTime = 0
    let validCompletionCount = 0
    
    completedTodos.forEach(todo => {
      const createdTime = new Date(todo.createdAt)
      const completedTime = new Date(todo.updatedAt)
      const timeDiff = (completedTime - createdTime) / (1000 * 60 * 60) // 转换为小时
      
      if (timeDiff > 0 && timeDiff < 24 * 30) { // 过滤掉异常数据（超过30天）
        totalCompletionTime += timeDiff
        validCompletionCount++
      }
    })
    
    const avgCompletionTime = validCompletionCount > 0 ? Math.round((totalCompletionTime / validCompletionCount) * 10) / 10 : 0
    
    return {
      thisMonth: thisMonthTodos.length,
      thisMonthCompleted,
      thisMonthRate,
      avgCompletionTime
    }
  }

  // 计算连续完成天数
  calculateConsecutiveDays(todos) {
    const completedDates = new Set()
    todos.forEach(todo => {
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
  }

  // 计算时间分布
  calculateTimeDistribution(todos) {
    const distribution = {
      morning: 0,    // 6-12点
      afternoon: 0,  // 12-18点
      evening: 0,    // 18-24点
      night: 0       // 0-6点
    }
    
    todos.forEach(todo => {
      if (todo.createdAt) {
        const hour = new Date(todo.createdAt).getHours()
        if (hour >= 6 && hour < 12) distribution.morning++
        else if (hour >= 12 && hour < 18) distribution.afternoon++
        else if (hour >= 18 && hour < 24) distribution.evening++
        else distribution.night++
      }
    })
    
    return distribution
  }

  // 计算近期趋势
  calculateRecentTrend(todos, days = 7) {
    const trend = []
    const now = new Date()
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      
      const created = todos.filter(todo => 
        todo.createdAt && todo.createdAt.startsWith(dateStr)
      ).length
      
      const completed = todos.filter(todo => 
        todo.updatedAt && todo.updatedAt.startsWith(dateStr) && todo.isCompleted
      ).length
      
      trend.push({
        date: date.getDate(),
        dateStr,
        created,
        completed
      })
    }
    
    return trend
  }

  // 计算逾期统计
  calculateOverdueStats(todos) {
    const now = new Date()
    const overdue = todos.filter(todo => {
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
    
    return { 
      total: overdue.length, 
      urgent, 
      normal,
      overdueList: overdue
    }
  }

  // 计算优先级分布
  calculatePriorityStats(todos, onlyPending = true) {
    const priorities = { high: 0, medium: 0, low: 0 }
    const filteredTodos = onlyPending ? todos.filter(todo => !todo.isCompleted) : todos
    
    filteredTodos.forEach(todo => {
      if (todo.priority) {
        priorities[todo.priority]++
      }
    })
    
    return priorities
  }

  // 计算分类分布
  calculateCategoryStats(todos, onlyPending = true) {
    const categories = {}
    const filteredTodos = onlyPending ? todos.filter(todo => !todo.isCompleted) : todos
    
    filteredTodos.forEach(todo => {
      const category = todo.category || '默认'
      categories[category] = (categories[category] || 0) + 1
    })
    
    return Object.entries(categories)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }

  // 计算本周统计
  calculateWeeklyStats(todos) {
    const now = new Date()
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - now.getDay())
    startOfWeek.setHours(0, 0, 0, 0)
    
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    const weeklyTodos = todos.filter(todo => {
      if (!todo.dueDate) return false
      const dueDate = new Date(todo.dueDate)
      return dueDate >= startOfWeek && dueDate <= endOfWeek
    })
    
    return {
      total: weeklyTodos.length,
      completed: weeklyTodos.filter(t => t.isCompleted).length,
      pending: weeklyTodos.filter(t => !t.isCompleted).length,
      todos: weeklyTodos
    }
  }

  // 生成统计报告
  generateReport(todos, stats) {
    const efficiencyMetrics = this.calculateEfficiencyMetrics(todos)
    const consecutiveDays = this.calculateConsecutiveDays(todos)
    const timeDistribution = this.calculateTimeDistribution(todos)
    const recentTrend = this.calculateRecentTrend(todos)
    const overdueStats = this.calculateOverdueStats(todos)
    const priorityStats = this.calculatePriorityStats(todos)
    const categoryStats = this.calculateCategoryStats(todos)
    const weeklyStats = this.calculateWeeklyStats(todos)
    
    return {
      导出时间: new Date().toLocaleString('zh-CN'),
      总体统计: {
        总待办事项: stats.total || 0,
        已完成: stats.completed || 0,
        进行中: stats.pending || 0,
        已逾期: stats.overdue || 0,
        完成率: Math.round((stats.completed / stats.total) * 100) + '%'
      },
      效率分析: {
        本月效率: efficiencyMetrics.thisMonthRate + '%',
        本月待办: efficiencyMetrics.thisMonth,
        本月完成: efficiencyMetrics.thisMonthCompleted,
        平均完成时间: efficiencyMetrics.avgCompletionTime + '小时',
        连续完成天数: consecutiveDays + '天'
      },
      时间分布: timeDistribution,
      优先级分布: priorityStats,
      分类分布: categoryStats,
      逾期详情: {
        总逾期: overdueStats.total,
        紧急逾期: overdueStats.urgent,
        普通逾期: overdueStats.normal
      },
      本周统计: {
        本周待办: weeklyStats.total,
        本周已完成: weeklyStats.completed,
        本周剩余: weeklyStats.pending
      },
      近7天趋势: recentTrend
    }
  }

  // 导出统计数据
  exportStats(report) {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `待办事项统计报告_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // 获取完整的统计信息
  async getCompleteStats() {
    try {
      const [basicStats, todayTodos, allTodos] = await Promise.all([
        this.getBasicStats(),
        this.getTodayTodos(),
        this.getAllTodos()
      ])
      
      return {
        basicStats,
        todayTodos,
        allTodos,
        efficiencyMetrics: this.calculateEfficiencyMetrics(allTodos),
        consecutiveDays: this.calculateConsecutiveDays(allTodos),
        timeDistribution: this.calculateTimeDistribution(allTodos),
        recentTrend: this.calculateRecentTrend(allTodos),
        overdueStats: this.calculateOverdueStats(allTodos),
        priorityStats: this.calculatePriorityStats(allTodos),
        categoryStats: this.calculateCategoryStats(allTodos),
        weeklyStats: this.calculateWeeklyStats(allTodos)
      }
    } catch (error) {
      console.error('获取完整统计失败:', error)
      throw error
    }
  }
}

export default new StatsService()
