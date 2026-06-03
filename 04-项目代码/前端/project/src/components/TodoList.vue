<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { PlusIcon, TrashIcon, CheckCircleIcon, CalendarIcon, ChartBarIcon, FunnelIcon, PencilIcon, PhotoIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import { CheckCircleIcon as CheckCircleSolidIcon } from '@heroicons/vue/24/solid'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { API_BASE_URL } from '../services/config.js'
import authService from '../services/authService.js'

const router = useRouter() 

// 基本状态
const todos = ref([])
const loading = ref(false)
const error = ref(null)
const showAddForm = ref(false)
const showFilters = ref(false)

// 编辑状态
const editingTodo = ref(null)
const showEditForm = ref(false)

// 图片识别相关状态
const showImageRecognition = ref(false)
const imageFile = ref(null)
const imagePreview = ref(null)
const recognitionLoading = ref(false)
const showRecognitionPreview = ref(false)
const recognizedSchedule = ref({
  value: '',
  dueDate: '',
  dueTime: '',
  category: '',
  priority: 'medium',
  reminderType: 'once',
  reminderDate: '',
  reminderTime: '',
  repeatDays: []
})

// 添加待办事项表单数据
const todoForm = ref({
  value: '',
  dueDate: '',
  dueTime: '',
  priority: 'medium',
  category: '默认',
  reminderType: 'once', // 新增：提醒类型 once, daily, weekly
  reminderDate: '', // 新增：提醒日期 YYYY-MM-DD
  reminderTime: '', // 新增：提醒时间 HH:MM
  repeatDays: [] // 新增：重复天数 [0,1,2,3,4,5,6] 对应周日到周六
})

// 筛选器状态
const filters = ref({
  status: 'all', // all, active, completed
  priority: 'all', // all, low, medium, high
  category: 'all', // all, 或具体分类
  overdue: false
})

// 可用的分类列表（从接口获取）
const categories = ref(['默认'])
const stats = ref({})

// 重置表单
const resetForm = () => {
  todoForm.value = {
    value: '',
    dueDate: '',
    dueTime: '',
    priority: 'medium',
    category: '默认',
    reminderType: 'once',
    reminderDate: '',
    reminderTime: '',
    repeatDays: []
  }
}

// 编辑相关函数
const startEdit = (todo) => {
  editingTodo.value = todo
  
  // 处理提醒相关字段
  let reminderType = 'once'
  let reminderDate = ''
  let reminderTime = ''
  let repeatDays = []
  
  if (todo.reminderType) {
    reminderType = todo.reminderType
  }
  if (todo.reminderDate) {
    reminderDate = todo.reminderDate
  }
  if (todo.reminderTime) {
    reminderTime = todo.reminderTime
  }
  if (todo.repeatDays && Array.isArray(todo.repeatDays)) {
    repeatDays = todo.repeatDays
  }
  
  // 预填充表单数据
  todoForm.value = {
    value: todo.value || '',
    dueDate: todo.dueDate || '',
    dueTime: todo.dueTime || '',
    priority: todo.priority || 'medium',
    category: todo.category || '默认',
    reminderType: todo.reminderType || 'once',
    reminderDate: todo.reminderDate || '',
    reminderTime: todo.reminderTime || '',
    repeatDays: todo.repeatDays || []
  }
  
  console.log('编辑数据预填充:', todoForm.value) // 调试信息
  
  showEditForm.value = true
  showAddForm.value = false
}

const cancelEdit = () => {
  editingTodo.value = null
  showEditForm.value = false
  resetForm()
}

// 更新待办事项
const updateTodo = async () => {
  if (!todoForm.value.value.trim()) {
    error.value = '待办事项内容不能为空'
    return
  }

  if (!editingTodo.value) {
    error.value = '没有选择要编辑的待办事项'
    return
  }
  
  // 验证提醒设置
  if (todoForm.value.reminderType === 'weekly' && (!todoForm.value.repeatDays || todoForm.value.repeatDays.length === 0)) {
    error.value = '每周提醒必须设置重复天数'
    return
  }
  
  if (todoForm.value.reminderType === 'once' && !todoForm.value.reminderDate) {
    error.value = '一次性提醒必须设置提醒日期'
    return
  }
  
  if (!todoForm.value.reminderTime) {
    error.value = '请设置提醒时间'
    return
  }

  try {
    loading.value = true
    error.value = null
    
    // 构建完整的更新数据
    const updateData = {
      value: todoForm.value.value.trim(),
      isCompleted: editingTodo.value.isCompleted || false,
      priority: todoForm.value.priority || 'medium',
      category: todoForm.value.category || '默认'
    }
    
    // 添加可选字段，确保格式正确
    if (todoForm.value.dueDate) {
      // 确保日期格式为 YYYY-MM-DD
      if (typeof todoForm.value.dueDate === 'string') {
        // 如果已经是字符串，检查格式
        if (todoForm.value.dueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
          updateData.dueDate = todoForm.value.dueDate
        } else {
          // 如果不是正确格式，尝试转换
          const date = new Date(todoForm.value.dueDate)
          updateData.dueDate = date.toISOString().split('T')[0]
        }
      } else if (todoForm.value.dueDate instanceof Date) {
        // 如果是Date对象，转换为YYYY-MM-DD格式
        updateData.dueDate = todoForm.value.dueDate.toISOString().split('T')[0]
      } else {
        // 其他情况，尝试创建Date对象再转换
        const date = new Date(todoForm.value.dueDate)
        if (!isNaN(date.getTime())) {
          updateData.dueDate = date.toISOString().split('T')[0]
        }
      }
    }
    if (todoForm.value.dueTime) {
      updateData.dueTime = todoForm.value.dueTime
    }
    // 添加提醒相关字段
    if (todoForm.value.reminderType) {
      updateData.reminderType = todoForm.value.reminderType
    }
    if (todoForm.value.reminderDate) {
      updateData.reminderDate = todoForm.value.reminderDate
    }
    if (todoForm.value.reminderTime) {
      updateData.reminderTime = todoForm.value.reminderTime
    }
    if (todoForm.value.repeatDays && todoForm.value.repeatDays.length > 0) {
      updateData.repeatDays = todoForm.value.repeatDays
    }

    console.log('发送更新数据:', updateData) // 调试信息

    const response = await authService.authenticatedFetch(`${API_BASE_URL}/update-todo/${editingTodo.value.id || editingTodo.value._id}`, {
      method: 'POST',
      body: JSON.stringify(updateData)
    })

    if (!response.ok) {
      let errorMessage = '更新失败'
      try {
        const errorData = await response.json()
        console.error('API错误响应:', errorData) // 调试信息
        errorMessage = errorData.message || errorData.error || `HTTP ${response.status}`
        if (errorData.errors && Array.isArray(errorData.errors)) {
          errorMessage += ': ' + errorData.errors.join(', ')
        }
      } catch (e) {
        errorMessage = `HTTP ${response.status} ${response.statusText}`
      }
      throw new Error(errorMessage)
    }

    // 更新本地数据
    const todoId = editingTodo.value.id || editingTodo.value._id
    const index = todos.value.findIndex(t => (t.id || t._id) === todoId)
    if (index !== -1) {
      todos.value[index] = {
        ...todos.value[index],
        ...updateData
      }
    }
    
    ElMessage.success('待办事项更新成功')
    cancelEdit()
    await fetchStats() // 更新统计信息
  } catch (err) {
    error.value = err.message
    console.error('更新待办事项失败:', err)
  } finally {
    loading.value = false
  }
}

// 获取统计信息
const fetchStats = async () => {
  try {
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/stats`)
    if (response.ok) {
      const data = await response.json()
      stats.value = data
      // 更新分类列表
      if (data.categories) {
        categories.value = ['全部', ...data.categories.map(c => c._id)]
      }
    }
  } catch (err) {
    console.error('获取统计信息失败:', err)
  }
}

// 获取待办事项（支持筛选）
const fetchTodos = async () => {
  try {
    loading.value = true
    error.value = null
    
    let url = `${API_BASE_URL}/get-todo`
    const params = new URLSearchParams()
    
    // 添加筛选参数
    if (filters.value.priority !== 'all') {
      params.append('priority', filters.value.priority)
    }
    if (filters.value.category !== 'all' && filters.value.category !== '全部') {
      params.append('category', filters.value.category)
    }
    if (filters.value.overdue) {
      params.append('overdue', 'true')
    }
    
    if (params.toString()) {
      url += '?' + params.toString()
    }
    
    const response = await authService.authenticatedFetch(url)
    if (!response.ok) {
      throw new Error(`获取待办事项失败: ${response.status} ${response.statusText}`)
    }
    
    const data = await response.json()
    
    // 确保数据是数组格式
    if (Array.isArray(data)) {
      todos.value = data
    } else {
      todos.value = []
      console.warn('API返回的数据格式不正确:', data)
    }
  } catch (err) {
    error.value = err.message
    console.error('获取待办事项失败:', err)
    todos.value = [] // 确保在错误时有默认值
  } finally {
    loading.value = false
  }
}

// 添加待办事项
const addTodo = async () => {
  if (!todoForm.value.value.trim()) {
    error.value = '待办事项内容不能为空'
    return
  }
  
  // 验证提醒设置
  if (todoForm.value.reminderType === 'weekly' && (!todoForm.value.repeatDays || todoForm.value.repeatDays.length === 0)) {
    error.value = '每周提醒必须设置重复天数'
    return
  }
  
  if (todoForm.value.reminderType === 'once' && !todoForm.value.reminderDate) {
    error.value = '一次性提醒必须设置提醒日期'
    return
  }
  
  if (!todoForm.value.reminderTime) {
    error.value = '请设置提醒时间'
    return
  }

  try {
    loading.value = true
    error.value = null
    
    // 构建请求数据
    const todoData = {
      value: todoForm.value.value.trim()
    }
    
    // 添加可选字段
    if (todoForm.value.dueDate) {
      // 确保日期格式为 YYYY-MM-DD
      if (typeof todoForm.value.dueDate === 'string') {
        // 如果已经是字符串，检查格式
        if (todoForm.value.dueDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
          todoData.dueDate = todoForm.value.dueDate
        } else {
          // 如果不是正确格式，尝试转换
          const date = new Date(todoForm.value.dueDate)
          todoData.dueDate = date.toISOString().split('T')[0]
        }
      } else if (todoForm.value.dueDate instanceof Date) {
        // 如果是Date对象，转换为YYYY-MM-DD格式
        todoData.dueDate = todoForm.value.dueDate.toISOString().split('T')[0]
      } else {
        // 其他情况，尝试创建Date对象再转换
        const date = new Date(todoForm.value.dueDate)
        if (!isNaN(date.getTime())) {
          todoData.dueDate = date.toISOString().split('T')[0]
        }
      }
    }
    if (todoForm.value.dueTime) {
      todoData.dueTime = todoForm.value.dueTime
    }
    if (todoForm.value.priority) {
      todoData.priority = todoForm.value.priority
    }
    if (todoForm.value.category) {
      todoData.category = todoForm.value.category
    }
    // 添加提醒相关字段
    if (todoForm.value.reminderType) {
      todoData.reminderType = todoForm.value.reminderType
    }
    if (todoForm.value.reminderDate) {
      todoData.reminderDate = todoForm.value.reminderDate
    }
    if (todoForm.value.reminderTime) {
      todoData.reminderTime = todoForm.value.reminderTime
    }
    if (todoForm.value.repeatDays && todoForm.value.repeatDays.length > 0) {
      todoData.repeatDays = todoForm.value.repeatDays
    }

    const response = await authService.authenticatedFetch(`${API_BASE_URL}/add-todo`, {
      method: 'POST',
      body: JSON.stringify(todoData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.message || '添加待办事项失败')
    }

    const newItem = await response.json()
    todos.value.unshift(newItem)
    resetForm()
    showAddForm.value = false
    await fetchStats() // 更新统计信息
  } catch (err) {
    error.value = err.message
    console.error('添加待办事项失败:', err)
  } finally {
    loading.value = false
  }
}

// 更新待办事项状态
const toggleTodo = async (todo) => {
  try {
    loading.value = true
    error.value = null
    
    // 构建完整的更新数据，包含所有现有字段
    const updateData = {
      value: todo.value,
      isCompleted: !todo.isCompleted,
      priority: todo.priority || 'medium',
      category: todo.category || '默认'
    }
    
    // 添加可选字段（只有当它们存在时）
    if (todo.dueDate) {
      // 确保日期格式为 YYYY-MM-DD
      const date = new Date(todo.dueDate)
      updateData.dueDate = date.toISOString().split('T')[0]
    }
    if (todo.dueTime) {
      updateData.dueTime = todo.dueTime
    }
    // 添加提醒相关字段
    if (todo.reminderType) {
      updateData.reminderType = todo.reminderType
    }
    if (todo.reminderDate) {
      updateData.reminderDate = todo.reminderDate
    }
    if (todo.reminderTime) {
      updateData.reminderTime = todo.reminderTime
    }
    if (todo.repeatDays && Array.isArray(todo.repeatDays)) {
      updateData.repeatDays = todo.repeatDays
    }
    
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/update-todo/${todo.id || todo._id}`, {
      method: 'POST',
      body: JSON.stringify(updateData)
    })

    if (!response.ok) {
      // 尝试获取错误详情
      let errorMessage = '服务器错误'
      try {
        const errorData = await response.json()
        errorMessage = errorData.message || errorData.error || `HTTP ${response.status}`
      } catch (e) {
        errorMessage = `HTTP ${response.status} ${response.statusText}`
      }
      throw new Error(errorMessage)
    }

    // 更新本地数据
    const todoId = todo.id || todo._id
    const index = todos.value.findIndex(t => (t.id || t._id) === todoId)
    if (index !== -1) {
      todos.value[index] = {
        ...todos.value[index],
        isCompleted: !todo.isCompleted
      }
    }
    await fetchStats() // 更新统计信息
  } catch (err) {
    error.value = err.message
    console.error('更新待办事项失败:', err)
  } finally {
    loading.value = false
  }
}

// 删除待办事项
const deleteTodo = async (todoId) => {
  if (!confirm('确定要删除这个待办事项吗？')) {
    return
  }
  
  try {
    loading.value = true
    error.value = null
    const response = await authService.authenticatedFetch(`${API_BASE_URL}/del-todo/${todoId}`, {
      method: 'POST'
    })

    if (!response.ok) {
      let errorMessage = '删除失败'
      try {
        const errorData = await response.json()
        errorMessage = errorData.message || errorData.error || `HTTP ${response.status}`
      } catch (e) {
        errorMessage = `HTTP ${response.status} ${response.statusText}`
      }
      throw new Error(errorMessage)
    }

    todos.value = todos.value.filter(todo => (todo.id || todo._id) !== todoId)
    await fetchStats() // 更新统计信息
  } catch (err) {
    error.value = err.message
    console.error('删除待办事项失败:', err)
  } finally {
    loading.value = false
  }
}

// 格式化日期时间显示
const formatDateTime = (date, time) => {
  if (!date) return ''
  const dateStr = new Date(date).toLocaleDateString('zh-CN')
  return time ? `${dateStr} ${time}` : dateStr
}

// 格式化提醒信息
const formatReminderInfo = (todo) => {
  if (!todo.reminderType) return ''
  
  const reminderTypeText = {
    'once': '一次性提醒',
    'daily': '每日提醒',
    'weekly': '每周提醒'
  }[todo.reminderType] || '提醒'
  
  let info = reminderTypeText
  
  // 只有一次性提醒才显示提醒日期
  if (todo.reminderType === 'once' && todo.reminderDate) {
    const date = new Date(todo.reminderDate)
    info += ` ${date.toLocaleDateString('zh-CN')}`
  }
  
  if (todo.reminderTime) {
    info += ` ${todo.reminderTime}`
  }
  
  if (todo.reminderType === 'weekly' && todo.repeatDays && Array.isArray(todo.repeatDays) && todo.repeatDays.length > 0) {
    const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const selectedDays = todo.repeatDays.map(day => dayNames[day]).join('、')
    info += ` (${selectedDays})`
  }
  
  return info
}

// 获取提醒状态
const getReminderStatus = (todo) => {
  if (!todo.reminderType || !todo.reminderTime) {
    return 'none'
  }
  
  // 如果后端返回了shouldSendReminder字段，直接使用
  if (todo.shouldSendReminder === false) {
    return 'sent' // 已提醒
  } else if (todo.shouldSendReminder === true) {
    return 'pending' // 待提醒
  }
  
  // 如果后端没有返回shouldSendReminder字段，自己计算
  const now = new Date()
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
  
  switch (todo.reminderType) {
    case 'once':
      if (todo.reminderDate && todo.reminderTime) {
        const reminderDateTime = new Date(`${todo.reminderDate}T${todo.reminderTime}`)
        const timeDiff = reminderDateTime.getTime() - now.getTime()
        // 如果提醒时间已经过了，标记为已提醒
        if (timeDiff < 0) {
          return 'sent'
        } else {
          return 'pending'
        }
      }
      break
      
    case 'daily':
      // 每日提醒：如果当前时间已经过了提醒时间，标记为已提醒
      if (currentTime > todo.reminderTime) {
        return 'sent'
      } else {
        return 'pending'
      }
      
    case 'weekly':
      if (todo.repeatDays && Array.isArray(todo.repeatDays) && todo.repeatDays.length > 0) {
        const currentDay = now.getDay() // 0=周日, 1=周一, ..., 6=周六
        // 如果今天是重复天数之一，且当前时间已经过了提醒时间，标记为已提醒
        if (todo.repeatDays.includes(currentDay) && currentTime > todo.reminderTime) {
          return 'sent'
        } else {
          return 'pending'
        }
      }
      break
  }
  
  return 'pending'
}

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

// 检查是否逾期
const isOverdue = (todo) => {
  if (!todo.dueDate) return false
  const now = new Date()
  const dueDate = new Date(todo.dueDate)
  if (todo.dueTime) {
    const [hours, minutes] = todo.dueTime.split(':')
    dueDate.setHours(parseInt(hours), parseInt(minutes))
  }
  return !todo.isCompleted && now > dueDate
}

// 过滤后的待办事项
const filteredTodos = computed(() => {
  let result = [...todos.value]
  
  // 按状态筛选
  if (filters.value.status === 'active') {
    result = result.filter(todo => !todo.isCompleted)
  } else if (filters.value.status === 'completed') {
    result = result.filter(todo => todo.isCompleted)
  }
  
  // 按优先级筛选
  if (filters.value.priority !== 'all') {
    result = result.filter(todo => todo.priority === filters.value.priority)
  }
  
  // 按分类筛选
  if (filters.value.category !== 'all' && filters.value.category !== '全部') {
    result = result.filter(todo => todo.category === filters.value.category)
  }
  
  // 按逾期筛选
  if (filters.value.overdue) {
    result = result.filter(todo => isOverdue(todo))
  }
  
  // 按优先级和截止时间排序
  result.sort((a, b) => {
    // 未完成的排在前面
    if (a.isCompleted !== b.isCompleted) {
      return a.isCompleted ? 1 : -1
    }
    
    // 按优先级排序
    const priorityOrder = { high: 3, medium: 2, low: 1 }
    const aPriority = priorityOrder[a.priority] || 2
    const bPriority = priorityOrder[b.priority] || 2
    
    if (aPriority !== bPriority) {
      return bPriority - aPriority
    }
    
    // 按截止时间排序
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate) - new Date(b.dueDate)
    }
    if (a.dueDate) return -1
    if (b.dueDate) return 1
    
    return 0
  })
  
  return result
})

// 跳转到日历页面
const goToCalendar = () => {
  router.push('/calendar')
}

// 跳转到统计页面
const goToStats = () => {
  router.push('/stats')
}

// 清除所有筛选
const clearFilters = () => {
  filters.value = {
    status: 'all',
    priority: 'all', 
    category: 'all',
    overdue: false
  }
}

// 监听筛选器变化
watch(filters, () => {
  fetchTodos()
}, { deep: true })

// 组件挂载时获取数据
onMounted(() => {
  fetchTodos()
  fetchStats()
  
  // 监听提醒状态更新事件
  window.addEventListener('reminderStatusUpdated', handleReminderStatusUpdate)
})

// 组件卸载时清理事件监听器
onUnmounted(() => {
  window.removeEventListener('reminderStatusUpdated', handleReminderStatusUpdate)
})

// 处理提醒状态更新
const handleReminderStatusUpdate = (event) => {
  const { todoId, reminderType, timestamp } = event.detail
  console.log('提醒状态已更新:', { todoId, reminderType, timestamp })
  
  // 刷新待办事项数据以更新提醒状态显示
  fetchTodos()
}



// 图片识别相关函数
const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (file) {
    imageFile.value = file
    const reader = new FileReader()
    reader.onload = (e) => {
      imagePreview.value = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const clearImage = () => {
  imageFile.value = null
  imagePreview.value = null
}

const openImageRecognition = () => {
  showImageRecognition.value = true
  showAddForm.value = false
  showEditForm.value = false
  clearImage()
}

const closeImageRecognition = () => {
  showImageRecognition.value = false
  showRecognitionPreview.value = false
  clearImage()
  recognizedSchedule.value = {
    value: '',
    dueDate: '',
    dueTime: '',
    category: '',
    priority: 'medium',
    reminderType: 'once',
    reminderDate: '',
    reminderTime: '',
    repeatDays: []
  }
}

// 识别图片中的日程信息
const recognizeSchedule = async () => {
  if (!imagePreview.value) {
    ElMessage.error('请先上传图片')
    return
  }

  try {
    recognitionLoading.value = true
    error.value = null

    const question = '请识别这张图片的内容，提取其中的日程信息，并严格按照以下格式返回你识别到的内容：\n待办事项：xxx\n截止日期：yyyy-mm-dd\n截止时间：HH:MM（如果没有时间信息可以省略这一行）\n分类：xx\n优先级：high/medium/low（如果没有优先级信息默认为medium）\n提醒类型：once/daily/weekly（如果没有提醒信息默认为once）\n提醒时间：HH:MM（如果没有提醒时间信息可以省略这一行）\n重复天数：0,1,2,3,4,5,6（只在提醒类型为weekly时需要，0=周日，1=周一，以此类推）\n\n请确保格式严格按照上述要求，每个字段占一行。'

    const response = await authService.authenticatedFetch(`${API_BASE_URL}/spark/image`, {
      method: 'POST',
      body: JSON.stringify({
        image: imagePreview.value.split(',')[1], // 移除 base64 前缀
        question: question
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || `图片识别失败: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()
    
    if (data.success) {
      // 解析AI返回的内容
      const aiResponse = data.data.answer
      console.log('AI识别结果:', aiResponse)
      
      const parsed = parseScheduleFromAI(aiResponse)
      if (parsed) {
        recognizedSchedule.value = parsed
        showRecognitionPreview.value = true
        ElMessage.success('图片识别成功！请确认识别结果')
      } else {
        throw new Error('未能识别到有效的日程信息，请重试或手动添加')
      }
    } else {
      throw new Error(data.message || '图片识别失败')
    }
  } catch (err) {
    error.value = err.message
    console.error('图片识别失败:', err)
    ElMessage.error(err.message)
  } finally {
    recognitionLoading.value = false
  }
}

// 解析AI返回的日程信息
const parseScheduleFromAI = (aiResponse) => {
  try {
    const result = {
      value: '',
      dueDate: '',
      dueTime: '',
      category: '',
      priority: 'medium',
      reminderType: 'once',
      reminderDate: '',
      reminderTime: '',
      repeatDays: []
    }

    console.log('正在解析AI响应:', aiResponse)

    // 更灵活的正则表达式，支持多种格式
    // 匹配：待办事项："xxx" 或 待办事项：xxx 或 待办事项:"xxx"
    const todoMatch = aiResponse.match(/待办事项[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                     aiResponse.match(/待办事项[：:]\s*(.+?)(?:\n|截止日期|分类|$)/)

    // 匹配：截止日期："2023-05-29" 或 截止日期：2023-05-29
    const dateMatch = aiResponse.match(/截止日期[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                     aiResponse.match(/截止日期[：:]\s*(.+?)(?:\n|截止时间|分类|$)/)

    // 匹配：截止时间："18:30" 或 截止时间：18:30
    const timeMatch = aiResponse.match(/截止时间[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                     aiResponse.match(/截止时间[：:]\s*(.+?)(?:\n|分类|$)/)

    // 匹配：分类："学术活动" 或 分类：学术活动
    const categoryMatch = aiResponse.match(/分类[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                         aiResponse.match(/分类[：:]\s*(.+?)(?:\n|$)/)

    // 匹配：优先级：high/medium/low
    const priorityMatch = aiResponse.match(/优先级[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                         aiResponse.match(/优先级[：:]\s*(.+?)(?:\n|$)/)

    // 匹配：提醒类型：once/daily/weekly
    const reminderTypeMatch = aiResponse.match(/提醒类型[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                             aiResponse.match(/提醒类型[：:]\s*(.+?)(?:\n|$)/)

    // 匹配：提醒时间：HH:MM
    const reminderTimeMatch = aiResponse.match(/提醒时间[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                             aiResponse.match(/提醒时间[：:]\s*(.+?)(?:\n|$)/)

    // 匹配：重复天数：0,1,2,3,4,5,6
    const repeatDaysMatch = aiResponse.match(/重复天数[：:]\s*[""]?([^""";\n\r]+?)[""]?(?:[;\n\r]|$)/) ||
                           aiResponse.match(/重复天数[：:]\s*(.+?)(?:\n|$)/)

    if (todoMatch) {
      result.value = todoMatch[1].trim()
      console.log('提取到待办事项:', result.value)
    }

    if (dateMatch) {
      const dateStr = dateMatch[1].trim()
      console.log('提取到截止日期:', dateStr)
      // 验证日期格式并转换
      if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        result.dueDate = dateStr
      } else {
        // 尝试其他日期格式的转换
        const date = new Date(dateStr)
        if (!isNaN(date.getTime())) {
          result.dueDate = date.toISOString().split('T')[0]
        }
      }
    }

    if (timeMatch) {
      const timeStr = timeMatch[1].trim()
      console.log('提取到截止时间:', timeStr)
      // 验证时间格式
      if (timeStr.match(/^\d{1,2}:\d{2}$/)) {
        result.dueTime = timeStr
      }
    }

    if (categoryMatch) {
      result.category = categoryMatch[1].trim()
      console.log('提取到分类:', result.category)
    }

    if (priorityMatch) {
      const priorityStr = priorityMatch[1].trim().toLowerCase()
      if (['high', 'medium', 'low'].includes(priorityStr)) {
        result.priority = priorityStr
        console.log('提取到优先级:', result.priority)
      }
    }

    if (reminderTypeMatch) {
      const reminderTypeStr = reminderTypeMatch[1].trim().toLowerCase()
      if (['once', 'daily', 'weekly'].includes(reminderTypeStr)) {
        result.reminderType = reminderTypeStr
        console.log('提取到提醒类型:', result.reminderType)
      }
    }

    if (reminderTimeMatch) {
      const reminderTimeStr = reminderTimeMatch[1].trim()
      console.log('提取到提醒时间:', reminderTimeStr)
      // 验证时间格式
      if (reminderTimeStr.match(/^\d{1,2}:\d{2}$/)) {
        result.reminderTime = reminderTimeStr
      }
    }

    if (repeatDaysMatch) {
      const repeatDaysStr = repeatDaysMatch[1].trim()
      console.log('提取到重复天数:', repeatDaysStr)
      // 解析重复天数，格式如：0,1,2,3,4,5,6
      const days = repeatDaysStr.split(',').map(day => parseInt(day.trim())).filter(day => !isNaN(day) && day >= 0 && day <= 6)
      if (days.length > 0) {
        result.repeatDays = days
      }
    }

    console.log('最终解析结果:', result)

    // 检查是否至少识别到了待办事项内容
    if (result.value) {
      return result
    } else {
      console.log('未找到待办事项内容，解析失败')
      return null
    }
  } catch (error) {
    console.error('解析AI响应失败:', error)
    return null
  }
}

// 确认添加识别到的日程
const confirmAddRecognizedSchedule = async () => {
  if (!recognizedSchedule.value.value.trim()) {
    ElMessage.error('待办事项内容不能为空')
    return
  }
  
  // 验证提醒设置
  if (recognizedSchedule.value.reminderType === 'weekly' && (!recognizedSchedule.value.repeatDays || recognizedSchedule.value.repeatDays.length === 0)) {
    ElMessage.error('每周提醒必须设置重复天数')
    return
  }
  
  if (recognizedSchedule.value.reminderType === 'once' && !recognizedSchedule.value.reminderDate) {
    ElMessage.error('一次性提醒必须设置提醒日期')
    return
  }
  
  if (!recognizedSchedule.value.reminderTime) {
    ElMessage.error('请设置提醒时间')
    return
  }

  try {
    loading.value = true
    error.value = null
    
    // 构建请求数据
    const todoData = {
      value: recognizedSchedule.value.value.trim(),
      priority: recognizedSchedule.value.priority || 'medium',
      category: recognizedSchedule.value.category || '默认'
    }
    
    // 添加可选字段
    if (recognizedSchedule.value.dueDate) {
      todoData.dueDate = recognizedSchedule.value.dueDate
    }
    if (recognizedSchedule.value.dueTime) {
      todoData.dueTime = recognizedSchedule.value.dueTime
    }
    
    // 添加提醒相关字段
    if (recognizedSchedule.value.reminderType) {
      todoData.reminderType = recognizedSchedule.value.reminderType
    }
    if (recognizedSchedule.value.reminderDate) {
      todoData.reminderDate = recognizedSchedule.value.reminderDate
    }
    if (recognizedSchedule.value.reminderTime) {
      todoData.reminderTime = recognizedSchedule.value.reminderTime
    }
    if (recognizedSchedule.value.repeatDays && recognizedSchedule.value.repeatDays.length > 0) {
      todoData.repeatDays = recognizedSchedule.value.repeatDays
    }

    console.log('发送识别的日程数据:', todoData)

    const response = await authService.authenticatedFetch(`${API_BASE_URL}/add-todo`, {
      method: 'POST',
      body: JSON.stringify(todoData)
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.message || '添加日程失败')
    }

    const newItem = await response.json()
    todos.value.unshift(newItem)
    closeImageRecognition()
    await fetchStats() // 更新统计信息
    ElMessage.success('日程添加成功！')
  } catch (err) {
    error.value = err.message
    console.error('添加识别的日程失败:', err)
    ElMessage.error(err.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="max-w-6xl mx-auto px-4 py-8">
    <!-- 头部工具栏 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">待办事项</h2>
        <div class="flex gap-2">
          <button
            @click="goToStats"
            class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
          >
            <ChartBarIcon class="h-5 w-5" />
            统计
          </button>
          <button
            @click="goToCalendar"
            class="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors flex items-center gap-2"
          >
            <CalendarIcon class="h-5 w-5" />
            日历
          </button>
          <button
            @click="showFilters = !showFilters"
            class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <FunnelIcon class="h-5 w-5" />
            筛选
          </button>
          <button
            @click="openImageRecognition"
            class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
          >
            <PhotoIcon class="h-5 w-5" />
            识别图片
          </button>
          <button
            @click="showAddForm = !showAddForm; showEditForm = false; resetForm()"
            class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
          >
            <PlusIcon class="h-5 w-5" />
            添加
          </button>
        </div>
      </div>

      <!-- 快速统计 -->
      <div v-if="stats.total" class="grid grid-cols-4 gap-4 mb-4">
        <div class="bg-blue-50 p-3 rounded-lg">
          <div class="text-2xl font-bold text-blue-600">{{ stats.total }}</div>
          <div class="text-sm text-blue-600">总计</div>
        </div>
        <div class="bg-green-50 p-3 rounded-lg">
          <div class="text-2xl font-bold text-green-600">{{ stats.completed }}</div>
          <div class="text-sm text-green-600">已完成</div>
        </div>
        <div class="bg-yellow-50 p-3 rounded-lg">
          <div class="text-2xl font-bold text-yellow-600">{{ stats.pending }}</div>
          <div class="text-sm text-yellow-600">待完成</div>
        </div>
        <div class="bg-red-50 p-3 rounded-lg">
          <div class="text-2xl font-bold text-red-600">{{ stats.overdue }}</div>
          <div class="text-sm text-red-600">已逾期</div>
        </div>
      </div>

      <!-- 筛选面板 -->
      <div v-if="showFilters" class="border-t pt-4 mt-4">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">状态</label>
            <select v-model="filters.status" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option value="all">全部</option>
              <option value="active">进行中</option>
              <option value="completed">已完成</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">优先级</label>
            <select v-model="filters.priority" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option value="all">全部</option>
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">分类</label>
            <select v-model="filters.category" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
              <option v-for="category in categories" :key="category" :value="category">{{ category }}</option>
            </select>
          </div>
          <div class="flex items-end">
            <label class="flex items-center">
              <input v-model="filters.overdue" type="checkbox" class="mr-2">
              <span class="text-sm text-gray-700 dark:text-gray-300">仅显示逾期</span>
            </label>
            <button @click="clearFilters" class="ml-4 px-3 py-2 text-sm bg-gray-500 text-white rounded hover:bg-gray-600">
              清除筛选
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加表单 -->
    <div v-if="showAddForm" class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">添加新待办事项</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">待办事项 *</label>
          <input
            v-model="todoForm.value"
            type="text"
            placeholder="请输入待办事项内容..."
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">截止日期</label>
          <el-date-picker
            v-model="todoForm.dueDate"
            type="date"
            placeholder="请选择日期"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%;"
            :editable="false"
            size="default"
            clearable
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">截止时间</label>
          <el-time-picker
            v-model="todoForm.dueTime"
            placeholder="请选择时间"
            format="HH:mm"
            value-format="HH:mm"
            style="width: 100%;"
            :editable="false"
            size="default"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">优先级</label>
          <select v-model="todoForm.priority" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">分类</label>
          <input
            v-model="todoForm.category"
            type="text"
            placeholder="工作, 个人, 学习..."
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒类型</label>
          <select v-model="todoForm.reminderType" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
            <option value="once">一次性提醒</option>
            <option value="daily">每日提醒</option>
            <option value="weekly">每周提醒</option>
          </select>
        </div>
        <div v-if="todoForm.reminderType === 'once'">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒日期</label>
          <el-date-picker
            v-model="todoForm.reminderDate"
            type="date"
            placeholder="请选择提醒日期"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%;"
            :editable="false"
            size="default"
            clearable
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒时间</label>
          <el-time-picker
            v-model="todoForm.reminderTime"
            placeholder="请选择提醒时间"
            format="HH:mm"
            value-format="HH:mm"
            style="width: 100%;"
            :editable="false"
            size="default"
          />
        </div>
        <div v-if="todoForm.reminderType === 'weekly'" class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">重复天数</label>
          <div class="flex flex-wrap gap-2">
            <label v-for="(day, index) in ['周日', '周一', '周二', '周三', '周四', '周五', '周六']" :key="index" class="flex items-center">
              <input
                type="checkbox"
                :value="index"
                v-model="todoForm.repeatDays"
                class="mr-1"
              />
              <span class="text-sm text-gray-700 dark:text-gray-300">{{ day }}</span>
            </label>
          </div>
        </div>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button
          @click="showAddForm = false; resetForm()"
          class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
        >
          取消
        </button>
        <button
          @click="addTodo"
          class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          添加
        </button>
      </div>
    </div>

    <!-- 编辑表单 -->
    <div v-if="showEditForm" class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h3 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">编辑待办事项</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">待办事项 *</label>
          <input
            v-model="todoForm.value"
            type="text"
            placeholder="请输入待办事项内容..."
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">截止日期</label>
          <el-date-picker
            v-model="todoForm.dueDate"
            type="date"
            placeholder="请选择日期"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%;"
            :editable="false"
            size="default"
            clearable
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">截止时间</label>
          <el-time-picker
            v-model="todoForm.dueTime"
            placeholder="请选择时间"
            format="HH:mm"
            value-format="HH:mm"
            style="width: 100%;"
            :editable="false"
            size="default"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">优先级</label>
          <select v-model="todoForm.priority" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">分类</label>
          <input
            v-model="todoForm.category"
            type="text"
            placeholder="工作, 个人, 学习..."
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒类型</label>
          <select v-model="todoForm.reminderType" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
            <option value="once">一次性提醒</option>
            <option value="daily">每日提醒</option>
            <option value="weekly">每周提醒</option>
          </select>
        </div>
        <div v-if="todoForm.reminderType === 'once'">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒日期</label>
          <el-date-picker
            v-model="todoForm.reminderDate"
            type="date"
            placeholder="请选择提醒日期"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%;"
            :editable="false"
            size="default"
            clearable
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">提醒时间</label>
          <el-time-picker
            v-model="todoForm.reminderTime"
            placeholder="请选择提醒时间"
            format="HH:mm"
            value-format="HH:mm"
            style="width: 100%;"
            :editable="false"
            size="default"
          />
        </div>
        <div v-if="todoForm.reminderType === 'weekly'" class="md:col-span-2">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">重复天数</label>
          <div class="flex flex-wrap gap-2">
            <label v-for="(day, index) in ['周日', '周一', '周二', '周三', '周四', '周五', '周六']" :key="index" class="flex items-center">
              <input
                type="checkbox"
                :value="index"
                v-model="todoForm.repeatDays"
                class="mr-1"
              />
              <span class="text-sm text-gray-700 dark:text-gray-300">{{ day }}</span>
            </label>
          </div>
        </div>
      </div>
      <div class="flex justify-end gap-2 mt-4">
        <button
          @click="cancelEdit"
          class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
        >
          取消
        </button>
        <button
          @click="updateTodo"
          class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
        >
          保存修改
        </button>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="error" class="mb-4 p-4 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-100 rounded-lg">
      {{ error }}
    </div>

    <!-- 待办事项列表 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg">
      <div v-if="filteredTodos.length === 0 && !loading" class="p-8 text-center text-gray-500 dark:text-gray-400">
        <div class="text-lg mb-2">暂无待办事项</div>
        <div class="text-sm">点击上方"添加"按钮创建你的第一个待办事项</div>
      </div>
      
      <TransitionGroup name="list" tag="div" class="divide-y divide-gray-200 dark:divide-gray-700">
        <div
          v-for="todo in filteredTodos"
          :key="todo.id || todo._id"
          class="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          :class="{ 'bg-red-50 dark:bg-red-900/20': isOverdue(todo) }"
        >
          <div class="flex items-start justify-between">
            <div class="flex items-start gap-3 flex-1">
              <button
                @click="toggleTodo(todo)"
                class="mt-1 text-gray-400 hover:text-primary-500 dark:text-gray-500 dark:hover:text-primary-400"
              >
                <CheckCircleSolidIcon
                  v-if="todo.isCompleted"
                  class="h-6 w-6 text-primary-500"
                />
                <CheckCircleIcon
                  v-else
                  class="h-6 w-6"
                />
              </button>
              
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-2">
                  <span
                    class="text-lg"
                    :class="{ 'line-through text-gray-500 dark:text-gray-400': todo.isCompleted }"
                  >
                    {{ todo.value }}
                  </span>
                  <span
                    v-if="todo.priority"
                    class="px-2 py-1 text-xs font-medium rounded-full"
                    :class="getPriorityColor(todo.priority)"
                  >
                    {{ getPriorityText(todo.priority) }}优先级
                  </span>
                  <span
                    v-if="isOverdue(todo)"
                    class="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-600"
                  >
                    已逾期
                  </span>
                </div>
                
                <div class="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <div v-if="todo.category" class="flex items-center gap-1">
                    <span>分类:</span>
                    <span class="font-medium">{{ todo.category }}</span>
                  </div>
                  <div v-if="todo.dueDate" class="flex items-center gap-1">
                    <span>截止:</span>
                    <span class="font-medium">{{ formatDateTime(todo.dueDate, todo.dueTime) }}</span>
                  </div>
                  <div v-if="todo.reminderType" class="flex items-center gap-1">
                    <span>提醒:</span>
                    <span class="font-medium">{{ formatReminderInfo(todo) }}</span>
                    <span v-if="getReminderStatus(todo) === 'sent'" class="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 px-2 py-1 rounded-full">
                      已提醒
                    </span>
                    <span v-else-if="getReminderStatus(todo) === 'pending'" class="text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 px-2 py-1 rounded-full">
                      待提醒
                    </span>
                    <span v-else class="text-xs bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200 px-2 py-1 rounded-full">
                      未设置
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="flex items-center gap-2">
              <button
                @click="startEdit(todo)"
                class="text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400"
                title="编辑"
              >
                <PencilIcon class="h-5 w-5" />
              </button>
              <button
                @click="deleteTodo(todo.id || todo._id)"
                class="text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400"
                title="删除"
              >
                <TrashIcon class="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </TransitionGroup>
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

    <!-- 图片识别预览 -->
    <div v-if="showImageRecognition" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">图片识别日程</h3>
          <button
            @click="closeImageRecognition"
            class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <XMarkIcon class="w-6 h-6" />
          </button>
        </div>
        
        <!-- 图片上传区域 -->
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            请上传包含日程信息的图片
          </label>
          <div class="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
            <input
              type="file"
              @change="handleImageUpload"
              accept="image/*"
              class="hidden"
              id="image-upload"
              :disabled="recognitionLoading"
            />
            <label
              for="image-upload"
              class="cursor-pointer flex flex-col items-center gap-2"
              :class="{ 'pointer-events-none opacity-50': recognitionLoading }"
            >
              <PhotoIcon class="w-8 h-8 text-gray-400" />
              <span class="text-sm text-gray-500 dark:text-gray-400">
                {{ imagePreview ? '重新选择图片' : '点击选择图片' }}
              </span>
            </label>
          </div>
        </div>

        <!-- 图片预览 -->
        <div v-if="imagePreview" class="mb-4">
          <img
            :src="imagePreview"
            alt="预览图片"
            class="w-full max-h-48 object-contain rounded-lg border border-gray-200 dark:border-gray-600"
          />
        </div>

        <!-- 操作按钮 -->
        <div class="flex justify-end gap-2">
          <button
            @click="closeImageRecognition"
            class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            :disabled="recognitionLoading"
          >
            取消
          </button>
          <button
            @click="recognizeSchedule"
            class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
            :disabled="!imagePreview || recognitionLoading"
          >
            <div v-if="recognitionLoading" class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <PhotoIcon v-else class="w-4 h-4" />
            {{ recognitionLoading ? '识别中...' : '开始识别' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 识别结果预览 -->
    <div v-if="showRecognitionPreview" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg font-semibold text-gray-900 dark:text-white">确认识别结果</h3>
          <button
            @click="closeImageRecognition"
            class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <XMarkIcon class="w-6 h-6" />
          </button>
        </div>

        <div class="text-sm text-gray-600 dark:text-gray-400 mb-4">
          请确认以下识别结果，您可以修改任何字段：
        </div>

        <!-- 识别结果表单 -->
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              待办事项 *
            </label>
            <input
              v-model="recognizedSchedule.value"
              type="text"
              placeholder="请输入待办事项内容..."
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                截止日期
              </label>
              <input
                v-model="recognizedSchedule.dueDate"
                type="date"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                截止时间
              </label>
              <input
                v-model="recognizedSchedule.dueTime"
                type="time"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                优先级
              </label>
              <select v-model="recognizedSchedule.priority" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                <option value="low">低</option>
                <option value="medium">中</option>
                <option value="high">高</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                分类
              </label>
              <input
                v-model="recognizedSchedule.category"
                type="text"
                placeholder="工作, 个人, 学习..."
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                提醒类型
              </label>
              <select v-model="recognizedSchedule.reminderType" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                <option value="once">一次性提醒</option>
                <option value="daily">每日提醒</option>
                <option value="weekly">每周提醒</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                提醒时间
              </label>
              <input
                v-model="recognizedSchedule.reminderTime"
                type="time"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          <div v-if="recognizedSchedule.reminderType === 'once'">
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              提醒日期
            </label>
            <input
              v-model="recognizedSchedule.reminderDate"
              type="date"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          <div v-if="recognizedSchedule.reminderType === 'weekly'">
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              重复天数
            </label>
            <div class="flex flex-wrap gap-2">
              <label v-for="(day, index) in ['周日', '周一', '周二', '周三', '周四', '周五', '周六']" :key="index" class="flex items-center">
                <input
                  type="checkbox"
                  :value="index"
                  v-model="recognizedSchedule.repeatDays"
                  class="mr-1"
                />
                <span class="text-sm text-gray-700 dark:text-gray-300">{{ day }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="flex justify-end gap-2 mt-6">
          <button
            @click="closeImageRecognition"
            class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            :disabled="loading"
          >
            取消
          </button>
          <button
            @click="confirmAddRecognizedSchedule"
            class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
            :disabled="loading || !recognizedSchedule.value.trim()"
          >
            <div v-if="loading" class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <CheckCircleIcon v-else class="w-4 h-4" />
            {{ loading ? '添加中...' : '确认添加' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

/* 暗色模式下待办事项列表优化 */
.dark .bg-white {
  background-color: #23272f !important;
}
.dark .text-gray-900 {
  color: #f3f4f6 !important;
}
.dark .text-gray-700 {
  color: #e5e7eb !important;
}
.dark .text-gray-600 {
  color: #d1d5db !important;
}
.dark .text-gray-500 {
  color: #bfc3ca !important;
}
.dark .text-gray-400 {
  color: #a1a1aa !important;
}
.dark .text-blue-600 {
  color: #60a5fa !important;
}
.dark .text-green-600 {
  color: #6ee7b7 !important;
}
.dark .text-yellow-600 {
  color: #fde68a !important;
}
.dark .text-red-600 {
  color: #fca5a5 !important;
}
.dark .bg-blue-50 {
  background-color: #1e293b !important;
}
.dark .bg-green-50 {
  background-color: #1e293b !important;
}
.dark .bg-yellow-50 {
  background-color: #1e293b !important;
}
.dark .bg-red-50 {
  background-color: #3b1d1d !important;
}
.dark .font-medium {
  color: #f3f4f6 !important;
}
.dark .text-lg {
  color: #f3f4f6 !important;
}
.dark .text-sm {
  color: #d1d5db !important;
}
.dark .text-xs {
  color: #bfc3ca !important;
}
</style> 