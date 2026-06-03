import { API_BASE_URL } from './config.js'

class MembershipService {
  constructor() {
    this.pointsKey = 'user_points'
    this.membershipKey = 'user_membership'
    this.checkInKey = 'last_checkin'
  }

  // 获取用户积分
  getPoints() {
    return parseInt(localStorage.getItem(this.pointsKey) || '0')
  }

  // 设置用户积分
  setPoints(points) {
    localStorage.setItem(this.pointsKey, points.toString())
  }

  // 增加积分
  addPoints(points, reason = '') {
    const currentPoints = this.getPoints()
    const newPoints = currentPoints + points
    this.setPoints(newPoints)
    
    // 记录积分历史
    this.recordPointHistory('earn', points, reason)
    
    // 检查是否升级
    this.checkLevelUp(currentPoints, newPoints)
    
    return newPoints
  }

  // 扣除积分
  deductPoints(points, reason = '') {
    const currentPoints = this.getPoints()
    const newPoints = Math.max(0, currentPoints - points)
    this.setPoints(newPoints)
    
    // 记录积分历史
    this.recordPointHistory('spend', points, reason)
    
    return newPoints
  }

  // 获取会员等级
  getMembershipLevel() {
    const points = this.getPoints()
    
    if (points >= 15000) {
      return { id: 'platinum', name: '铂金会员', level: 4 }
    } else if (points >= 5000) {
      return { id: 'gold', name: '黄金会员', level: 3 }
    } else if (points >= 1000) {
      return { id: 'silver', name: '白银会员', level: 2 }
    } else {
      return { id: 'bronze', name: '青铜会员', level: 1 }
    }
  }

  // 检查是否升级
  checkLevelUp(oldPoints, newPoints) {
    const oldLevel = this.getMembershipLevelByPoints(oldPoints)
    const newLevel = this.getMembershipLevelByPoints(newPoints)
    
    if (newLevel.level > oldLevel.level) {
      // 触发升级事件
      this.triggerLevelUp(newLevel)
      return true
    }
    return false
  }

  // 根据积分获取等级
  getMembershipLevelByPoints(points) {
    if (points >= 15000) {
      return { id: 'platinum', name: '铂金会员', level: 4 }
    } else if (points >= 5000) {
      return { id: 'gold', name: '黄金会员', level: 3 }
    } else if (points >= 1000) {
      return { id: 'silver', name: '白银会员', level: 2 }
    } else {
      return { id: 'bronze', name: '青铜会员', level: 1 }
    }
  }

  // 触发升级事件
  triggerLevelUp(newLevel) {
    // 可以在这里添加升级奖励逻辑
    console.log(`恭喜升级到${newLevel.name}！`)
    
    // 触发自定义事件
    window.dispatchEvent(new CustomEvent('membershipLevelUp', {
      detail: { newLevel }
    }))
  }

  // 每日签到
  async dailyCheckIn() {
    const today = new Date().toDateString()
    const lastCheckIn = localStorage.getItem(this.checkInKey)
    
    if (lastCheckIn === today) {
      throw new Error('今天已经签到过了')
    }
    
    // 计算连续签到天数
    const consecutiveDays = this.getConsecutiveCheckInDays()
    let points = 10 // 基础签到积分
    
    // 连续签到奖励
    if (consecutiveDays >= 7) {
      points += 20 // 连续7天额外奖励
    } else if (consecutiveDays >= 3) {
      points += 10 // 连续3天额外奖励
    }
    
    // 添加积分
    const newPoints = this.addPoints(points, `每日签到${consecutiveDays + 1}天`)
    
    // 记录签到时间
    localStorage.setItem(this.checkInKey, today)
    
    return {
      success: true,
      points: newPoints,
      earned: points,
      consecutiveDays: consecutiveDays + 1
    }
  }

  // 获取连续签到天数
  getConsecutiveCheckInDays() {
    const lastCheckIn = localStorage.getItem(this.checkInKey)
    if (!lastCheckIn) return 0
    
    const lastDate = new Date(lastCheckIn)
    const today = new Date()
    const diffTime = Math.abs(today - lastDate)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    // 如果超过1天，重置连续天数
    if (diffDays > 1) return 0
    
    // 这里可以扩展为从localStorage读取连续天数
    return parseInt(localStorage.getItem('consecutive_checkin_days') || '0')
  }

  // 完成任务奖励
  completeTask(taskName) {
    const points = 5
    const newPoints = this.addPoints(points, `完成任务：${taskName}`)
    
    return {
      success: true,
      points: newPoints,
      earned: points
    }
  }

  // 邀请好友奖励
  inviteFriend(friendName) {
    const points = 100
    const newPoints = this.addPoints(points, `邀请好友：${friendName}`)
    
    return {
      success: true,
      points: newPoints,
      earned: points
    }
  }

  // 获取积分历史
  getPointHistory() {
    const history = localStorage.getItem('point_history')
    return history ? JSON.parse(history) : []
  }

  // 记录积分历史
  recordPointHistory(type, points, reason) {
    const history = this.getPointHistory()
    const record = {
      id: Date.now(),
      type,
      points,
      reason,
      date: new Date().toISOString()
    }
    
    history.unshift(record)
    
    // 只保留最近100条记录
    if (history.length > 100) {
      history.splice(100)
    }
    
    localStorage.setItem('point_history', JSON.stringify(history))
  }

  // 检查特权
  hasPrivilege(privilegeId) {
    const level = this.getMembershipLevel()
    const privileges = this.getPrivilegesByLevel(level.id)
    return privileges.some(p => p.id === privilegeId)
  }

  // 根据等级获取特权
  getPrivilegesByLevel(levelId) {
    const privileges = {
      bronze: [
        { id: 'basic_features', name: '基础功能', description: '使用所有基础功能' },
        { id: 'standard_support', name: '标准客服', description: '工作日客服支持' }
      ],
      silver: [
        { id: 'basic_features', name: '基础功能', description: '使用所有基础功能' },
        { id: 'priority_support', name: '优先客服', description: '7×24小时客服支持' },
        { id: 'exclusive_themes', name: '专属主题', description: '解锁专属界面主题' },
        { id: 'data_export', name: '数据导出', description: '支持数据导出功能' }
      ],
      gold: [
        { id: 'basic_features', name: '基础功能', description: '使用所有基础功能' },
        { id: 'vip_support', name: 'VIP客服', description: '专属客服经理' },
        { id: 'all_themes', name: '高级主题', description: '解锁所有主题' },
        { id: 'data_backup', name: '数据备份', description: '云端数据备份' },
        { id: 'advanced_stats', name: '高级统计', description: '详细数据分析报告' },
        { id: 'api_access', name: 'API访问', description: '开放API接口' }
      ],
      platinum: [
        { id: 'all_features', name: '所有功能', description: '解锁所有功能' },
        { id: 'exclusive_service', name: '专属服务', description: '一对一专属服务' },
        { id: 'custom_development', name: '定制开发', description: '个性化功能定制' },
        { id: 'priority_updates', name: '优先更新', description: '优先体验新功能' },
        { id: 'unlimited_storage', name: '无限存储', description: '无限制数据存储' },
        { id: 'enterprise_support', name: '企业支持', description: '企业级技术支持' }
      ]
    }
    
    return privileges[levelId] || privileges.bronze
  }

  // 获取用户会员信息
  getUserMembership() {
    const points = this.getPoints()
    const level = this.getMembershipLevel()
    const privileges = this.getPrivilegesByLevel(level.id)
    const history = this.getPointHistory()
    
    return {
      points,
      level,
      privileges,
      history,
      nextLevel: this.getNextLevel(level.level),
      pointsToNextLevel: this.getPointsToNextLevel(points, level.level)
    }
  }

  // 获取下一等级
  getNextLevel(currentLevel) {
    const levels = [
      { id: 'bronze', name: '青铜会员', pointsRequired: 0 },
      { id: 'silver', name: '白银会员', pointsRequired: 1000 },
      { id: 'gold', name: '黄金会员', pointsRequired: 5000 },
      { id: 'platinum', name: '铂金会员', pointsRequired: 15000 }
    ]
    
    if (currentLevel < levels.length) {
      return levels[currentLevel]
    }
    return null
  }

  // 获取距离下一等级的积分
  getPointsToNextLevel(currentPoints, currentLevel) {
    const nextLevel = this.getNextLevel(currentLevel)
    if (!nextLevel) return 0
    
    return Math.max(0, nextLevel.pointsRequired - currentPoints)
  }

  // 重置用户数据（用于测试）
  resetUserData() {
    localStorage.removeItem(this.pointsKey)
    localStorage.removeItem(this.membershipKey)
    localStorage.removeItem(this.checkInKey)
    localStorage.removeItem('point_history')
    localStorage.removeItem('consecutive_checkin_days')
  }
}

// 创建单例实例
const membershipService = new MembershipService()

export default membershipService

