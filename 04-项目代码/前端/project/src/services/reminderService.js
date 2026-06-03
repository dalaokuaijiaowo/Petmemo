import { API_BASE_URL } from './config.js'
import authService from './authService.js'
import { PETS } from '../constants/pets.js'

class ReminderService {
  constructor() {
    this.reminderTimer = null
    this.checkInterval = 60000 // 每分钟检查一次
    this.isRunning = false
    this.callbacks = []
    // 添加已提醒记录，避免重复提醒
    this.remindedTodos = new Set() // 存储已提醒的待办事项ID和提醒类型
  }

  // 启动提醒服务
  start() {
    if (this.isRunning) return
    
    this.isRunning = true
    this.checkReminders()
    this.reminderTimer = setInterval(() => {
      this.checkReminders()
    }, this.checkInterval)
    
    console.log('提醒服务已启动')
  }

  // 停止提醒服务
  stop() {
    if (this.reminderTimer) {
      clearInterval(this.reminderTimer)
      this.reminderTimer = null
    }
    this.isRunning = false
    console.log('提醒服务已停止')
  }

  // 添加提醒回调
  addCallback(callback) {
    this.callbacks.push(callback)
  }

  // 移除提醒回调
  removeCallback(callback) {
    const index = this.callbacks.indexOf(callback)
    if (index > -1) {
      this.callbacks.splice(index, 1)
    }
  }

  // 生成提醒唯一标识
  getReminderKey(todoId, type) {
    const today = new Date().toISOString().split('T')[0] // 获取今天的日期 YYYY-MM-DD
    
    // 对于逾期提醒，加上日期标识，这样每天都可以提醒一次
    if (type === 'overdue') {
      return `${todoId}_${type}_${today}`
    }
    // 对于每日提醒和每周提醒，加上日期标识，这样每天都可以提醒一次
    if (type === 'reminder') {
      return `${todoId}_${type}_${today}`
    }
    // 其他类型的提醒只提醒一次
    return `${todoId}_${type}`
  }

  // 检查是否已经提醒过
  hasBeenReminded(todoId, type) {
    const key = this.getReminderKey(todoId, type)
    return this.remindedTodos.has(key)
  }

  // 标记为已提醒
  markAsReminded(todoId, type) {
    const key = this.getReminderKey(todoId, type)
    this.remindedTodos.add(key)
  }

  // 清理已完成或删除的待办事项的提醒记录
  cleanupReminderRecords(currentTodos) {
    const currentTodoIds = new Set(currentTodos.map(todo => todo.id || todo._id))
    const keysToRemove = []
    const today = new Date()
    const threeDaysAgo = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000) // 3天前
    
    this.remindedTodos.forEach(key => {
      const parts = key.split('_')
      const todoId = parts[0]
      const type = parts[1]
      const dateStr = parts[2] // 对于过期提醒和提醒会有日期部分
      
      // 如果待办事项已被删除或完成，删除相关记录
      if (!currentTodoIds.has(todoId)) {
        keysToRemove.push(key)
      }
      // 对于过期提醒，清理3天前的旧记录
      else if (type === 'overdue' && dateStr) {
        const recordDate = new Date(dateStr)
        if (recordDate < threeDaysAgo) {
          keysToRemove.push(key)
        }
      }
      // 对于提醒记录，清理1天前的旧记录（每日提醒和每周提醒）
      else if (type === 'reminder' && dateStr) {
        const recordDate = new Date(dateStr)
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
        if (recordDate < yesterday) {
          keysToRemove.push(key)
        }
      }
    })
    
    keysToRemove.forEach(key => this.remindedTodos.delete(key))
  }

  // 检查提醒
  async checkReminders() {
    try {
      // 获取所有待办事项
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/get-todo`)
      if (!response.ok) return
      
      const todos = await response.json()
      const now = new Date()
      const currentHour = now.getHours()
      const currentMinute = now.getMinutes()
      
      // 调试信息
      const overdueCount = todos.filter(todo => {
        if (!todo.dueDate || todo.isCompleted) return false
        const dueDate = new Date(todo.dueDate)
        if (todo.dueTime) {
          const [hours, minutes] = todo.dueTime.split(':')
          dueDate.setHours(parseInt(hours), parseInt(minutes))
        }
        return now > dueDate
      }).length
      
      if (overdueCount > 0) {
        console.log(`检查提醒 - 发现 ${overdueCount} 个过期待办事项`)
        this.debugReminderRecords()
      }
      
      // 调试：只在有提醒信息时显示
      const todosWithReminders = todos.filter(todo => todo.reminderType || todo.reminderTime)
      if (todosWithReminders.length > 0) {
        console.log(`发现 ${todosWithReminders.length} 个待办事项设置了提醒`)
      }
      
      // 清理已完成或删除的待办事项的提醒记录
      this.cleanupReminderRecords(todos)
      
      // 检查提醒时间
      todos.forEach(todo => {
        if (todo.isCompleted) return
        
        const todoId = todo.id || todo._id // 兼容不同的ID字段
        
        // 检查是否需要发送提醒
        if (todo.shouldSendReminder) {
          this.triggerReminder(todo, 'reminder')
          // 提醒后调用接口标记为已发送
          this.markReminderAsSent(todoId)
        } else {
          // 如果后端没有返回shouldSendReminder字段，我们自己计算提醒时间
          this.checkReminderTime(todo, todoId, now)
        }
        
        // 检查截止时间
        if (todo.dueDate) {
          const dueDate = new Date(todo.dueDate)
          if (todo.dueTime) {
            const [hours, minutes] = todo.dueTime.split(':')
            dueDate.setHours(parseInt(hours), parseInt(minutes))
          } else {
            dueDate.setHours(23, 59, 59) // 如果没有设置时间，默认为当天结束
          }
          
          const timeDiff = dueDate.getTime() - now.getTime()
          
          // 如果即将逾期（1小时内）且未提醒过
          if (timeDiff > 0 && timeDiff <= 3600000 && !this.hasBeenReminded(todoId, 'deadline')) {
            this.triggerReminder(todo, 'deadline')
            this.markAsReminded(todoId, 'deadline')
          }
          // 如果已经逾期且今天未提醒过（每天提醒一次）
          else if (timeDiff < 0 && !this.hasBeenReminded(todoId, 'overdue')) {
            // 只在每天的上午9点到下午6点之间发送过期提醒，避免频繁打扰
            if (currentHour >= 9 && currentHour <= 18) {
              console.log(`发送过期提醒: ${todo.value} (ID: ${todoId})`)
              this.triggerReminder(todo, 'overdue')
              this.markAsReminded(todoId, 'overdue')
            }
          }
        }
      })
      
      // 检查特殊时间提醒
      this.checkSpecialTimeReminders(todos, currentHour, currentMinute)
      
    } catch (error) {
      console.error('检查提醒失败:', error)
    }
  }

  // 检查提醒时间
  checkReminderTime(todo, todoId, now) {
    const reminderType = todo.reminderType || 'once'
    const reminderTime = todo.reminderTime
    const reminderDate = todo.reminderDate
    const repeatDays = todo.repeatDays || []
    
    if (!reminderTime) return
    
    // 调试信息 - 只显示事件内容
    console.log(`检查提醒: ${todo.value}`)
    
    // 根据提醒类型计算提醒时间
    let shouldRemind = false
    
    switch (reminderType) {
      case 'once':
        // 一次性提醒：检查提醒日期和时间
        if (reminderDate && reminderTime) {
          const reminderDateTime = new Date(`${reminderDate}T${reminderTime}`)
          const timeDiff = reminderDateTime.getTime() - now.getTime()
          // 如果提醒时间在5分钟内且未提醒过
          if (timeDiff > 0 && timeDiff <= 300000 && !this.hasBeenReminded(todoId, 'reminder')) {
            shouldRemind = true
            console.log(`触发提醒: ${todo.value}`)
          }
          // 如果提醒时间已经过了但还没有提醒过，也触发提醒
          else if (timeDiff < 0 && !this.hasBeenReminded(todoId, 'reminder')) {
            shouldRemind = true
            console.log(`触发提醒（已过期）: ${todo.value}`)
          }
        }
        break
        
      case 'daily':
        // 每日提醒：检查当前时间是否匹配提醒时间
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
        if (currentTime === reminderTime && !this.hasBeenReminded(todoId, 'reminder')) {
          shouldRemind = true
          console.log(`触发提醒: ${todo.value}`)
        }
        break
        
      case 'weekly':
        // 每周提醒：检查当前星期几是否在重复天数中，且时间匹配
        if (repeatDays.length > 0) {
          const currentDay = now.getDay() // 0=周日, 1=周一, ..., 6=周六
          const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
          if (repeatDays.includes(currentDay) && currentTime === reminderTime && !this.hasBeenReminded(todoId, 'reminder')) {
            shouldRemind = true
            console.log(`触发提醒: ${todo.value}`)
          }
        }
        break
    }
    
    if (shouldRemind) {
      this.triggerReminder(todo, 'reminder')
      this.markAsReminded(todoId, 'reminder')
    }
  }

  // 标记提醒为已发送
  async markReminderAsSent(todoId) {
    try {
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/mark-reminder-sent/${todoId}`, {
        method: 'POST'
      })
      
      if (response.ok) {
        console.log(`提醒已标记为已发送: ${todoId}`)
      } else {
        console.error('标记提醒失败:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('标记提醒失败:', error)
    }
  }

  // 检查特殊时间提醒
  checkSpecialTimeReminders(todos, currentHour, currentMinute) {
    // 早上9点提醒未完成的重要任务
    if (currentHour === 9 && currentMinute === 0) {
      const importantTodos = todos.filter(todo => 
        !todo.isCompleted && 
        todo.priority === 'high' && 
        todo.dueDate && 
        new Date(todo.dueDate) >= new Date()
      )
      
      if (importantTodos.length > 0) {
        const mostImportant = importantTodos[0] // 取第一个重要任务
        if (!this.hasBeenReminded(mostImportant.id || mostImportant._id, 'morning')) {
          this.triggerReminder(mostImportant, 'morning')
          this.markAsReminded(mostImportant.id || mostImportant._id, 'morning')
        }
      }
    }
    
    // 晚上8点提醒未完成的任务
    if (currentHour === 20 && currentMinute === 0) {
      const incompleteTodos = todos.filter(todo => 
        !todo.isCompleted && 
        todo.dueDate && 
        new Date(todo.dueDate) >= new Date()
      )
      
      if (incompleteTodos.length > 0) {
        const firstTodo = incompleteTodos[0] // 取第一个未完成任务
        if (!this.hasBeenReminded(firstTodo.id || firstTodo._id, 'evening')) {
          this.triggerReminder(firstTodo, 'evening')
          this.markAsReminded(firstTodo.id || firstTodo._id, 'evening')
        }
      }
    }
  }

  // 触发提醒
  triggerReminder(todo, type) {
    const reminderData = {
      todo,
      type,
      timestamp: new Date().toISOString()
    }
    
    // 通知所有回调
    this.callbacks.forEach(callback => {
      try {
        callback(reminderData)
      } catch (error) {
        console.error('提醒回调执行失败:', error)
      }
    })
  }

  // 生成AI提醒消息
  generateReminderMessage(todo, type) {
    const formatTime = (time) => {
      if (!time) return ''
      return ` ${time}`
    }
    
    const formatDate = (date) => {
      if (!date) return ''
      return new Date(date).toLocaleDateString('zh-CN')
    }
    
    // 获取提醒类型描述
    const getReminderTypeText = (reminderType) => {
      switch (reminderType) {
        case 'once': return '一次性提醒'
        case 'daily': return '每日提醒'
        case 'weekly': return '每周提醒'
        default: return '提醒'
      }
    }
    
    // 获取重复天数描述
    const getRepeatDaysText = (repeatDays) => {
      if (!repeatDays || !Array.isArray(repeatDays) || repeatDays.length === 0) return ''
      
      const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      const selectedDays = repeatDays.map(day => dayNames[day]).join('、')
      return ` (${selectedDays})`
    }
    
    // 获取当前选择的宠物角色
    const selectedPetId = localStorage.getItem('selectedPet') || 'mushroom'
    const selectedPet = PETS.find(pet => pet.id === selectedPetId) || PETS.find(pet => pet.id === 'mushroom')
    const currentRole = selectedPet.description
    
    // 根据提醒类型和任务内容生成更个性化的消息
    let message = ''
    const taskContent = todo.value || todo.title || '任务'
    const priority = todo.priority || 'normal'
    const dueDate = todo.dueDate
    const dueTime = todo.dueTime
    const reminderDate = todo.reminderDate
    const reminderTime = todo.reminderTime
    
    // 获取当前时间信息
    const now = new Date()
    const currentHour = now.getHours()
    const isMorning = currentHour >= 6 && currentHour < 12
    const isAfternoon = currentHour >= 12 && currentHour < 18
    const isEvening = currentHour >= 18 && currentHour < 22
    const isNight = currentHour >= 22 || currentHour < 6
    
    // 时间问候语
    let timeGreeting = ''
    if (isMorning) timeGreeting = '早上好！'
    else if (isAfternoon) timeGreeting = '下午好！'
    else if (isEvening) timeGreeting = '晚上好！'
    else timeGreeting = '夜深了，'
    
    // 优先级描述
    const priorityText = this.getPriorityText(priority)
    
    switch (type) {
      case 'reminder':
        const reminderTypeText = getReminderTypeText(todo.reminderType || 'once')
        const repeatDaysText = getRepeatDaysText(todo.repeatDays)
        let reminderInfo = reminderTypeText
        
        // 根据提醒类型添加具体信息
        if (todo.reminderType === 'once' && reminderDate) {
          const date = new Date(reminderDate)
          reminderInfo += ` ${date.toLocaleDateString('zh-CN')}`
        }
        
        if (reminderTime) {
          reminderInfo += ` ${reminderTime}`
        }
        
        reminderInfo += repeatDaysText
        
        if (priority === 'high') {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：重要任务"${taskContent}"需要注意了！这是一个${priorityText}任务，${reminderInfo}，需要优先处理。`
        } else {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"需要注意了！${reminderInfo}。`
        }
        break
        
      case 'deadline':
        if (dueTime) {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"即将在${dueTime}到期了！这是一个${priorityText}任务，需要尽快完成。`
        } else {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"即将到期了！这是一个${priorityText}任务，需要尽快完成。`
        }
        break
        
      case 'overdue':
        const overdueDays = dueDate ? Math.floor((now - new Date(dueDate)) / (1000 * 60 * 60 * 24)) : 0
        if (overdueDays > 0) {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"已经过期${overdueDays}天了，这是一个${priorityText}任务，需要尽快处理！`
        } else {
          message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"已经过期了，这是一个${priorityText}任务，需要尽快处理！`
        }
        break
        
      case 'morning':
        message = `${timeGreeting}请用简短温暖的话语提醒用户：新的一天开始了，记得查看今天的任务"${taskContent}"哦！`
        break
        
      case 'evening':
        message = `${timeGreeting}请用简短温暖的话语提醒用户：今天还有任务"${taskContent}"没有完成，记得及时处理哦！`
        break
        
      default:
        message = `${timeGreeting}请用简短温暖的话语提醒用户：任务"${taskContent}"需要注意了！`
    }
    
    return `${currentRole}\n\n${message}`
  }

  // 获取优先级文本
  getPriorityText(priority) {
    switch (priority) {
      case 'high': return '高优先级'
      case 'medium': return '中优先级'
      case 'low': return '低优先级'
      default: return '普通'
    }
  }

  // 调试方法：显示当前提醒记录
  debugReminderRecords() {
    console.log('当前提醒记录:', Array.from(this.remindedTodos))
    console.log('记录数量:', this.remindedTodos.size)
  }

  // 调试方法：显示所有待办事项的提醒信息
  debugTodoReminders(todos) {
    console.log('=== 待办事项提醒信息 ===')
    todos.forEach(todo => {
      if (todo.reminderType || todo.reminderTime) {
        console.log(`ID: ${todo.id || todo._id}`)
        console.log(`内容: ${todo.value}`)
        console.log(`提醒类型: ${todo.reminderType || '无'}`)
        console.log(`提醒时间: ${todo.reminderTime || '无'}`)
        console.log(`提醒日期: ${todo.reminderDate || '无'}`)
        console.log(`重复天数: ${todo.repeatDays ? todo.repeatDays.join(',') : '无'}`)
        console.log(`已完成: ${todo.isCompleted}`)
        console.log('---')
      }
    })
    console.log('=== 提醒信息结束 ===')
  }

  // AI对话队列
  aiChatQueue = []
  isProcessingAiChat = false

  // 发送提醒到聊天界面
  async sendReminderToChat(reminderData) {
    // 添加到队列
    this.aiChatQueue.push(reminderData)
    
    // 如果当前没有在处理，开始处理队列
    if (!this.isProcessingAiChat) {
      this.processAiChatQueue()
    }
  }

  // 处理AI对话队列
  async processAiChatQueue() {
    if (this.aiChatQueue.length === 0) {
      this.isProcessingAiChat = false
      return
    }

    this.isProcessingAiChat = true
    
    try {
      const reminderData = this.aiChatQueue.shift()
      const message = this.generateReminderMessage(reminderData.todo, reminderData.type)
      
      // 获取当前选择的宠物角色描述
      const selectedPetId = localStorage.getItem('selectedPet') || 'mushroom'
      const selectedPet = PETS.find(pet => pet.id === selectedPetId) || PETS.find(pet => pet.id === 'mushroom')
      const currentRole = selectedPet.description
      
      // 构建API请求
      const requestBody = `${currentRole}\n\n${message}`
      
      const response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/chat`, {
        method: 'POST',
        body: JSON.stringify({ question: requestBody })
      })
      
      if (response.ok) {
        const result = await response.json()
        
        // 获取AI回复内容
        const aiResponse = result.data?.answer || result.answer || '收到提醒！'
        
        // 触发自定义事件通知聊天界面更新
        window.dispatchEvent(new CustomEvent('reminderSent', { 
          detail: { 
            aiResponse: aiResponse,
            reminderType: reminderData.type,
            todo: reminderData.todo
          } 
        }))
        
        // 触发提醒状态更新事件，通知界面刷新提醒状态
        window.dispatchEvent(new CustomEvent('reminderStatusUpdated', { 
          detail: { 
            todoId: reminderData.todo.id || reminderData.todo._id,
            reminderType: reminderData.type,
            timestamp: new Date().toISOString()
          } 
        }))
        
        console.log('提醒已发送到聊天界面:', aiResponse)
      } else {
        console.error('API请求失败:', response.status, response.statusText)
      }
    } catch (error) {
      console.error('发送提醒到聊天失败:', error)
    }
    
    // 延迟1秒后处理下一个请求，避免API限流
    setTimeout(() => {
      this.processAiChatQueue()
    }, 1000)
  }
}

// 创建单例实例
const reminderService = new ReminderService()

export default reminderService 