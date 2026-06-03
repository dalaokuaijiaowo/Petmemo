<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import rabbitImg from '@/assets/rabbit.png'
import mushroomImg from '@/assets/mushroom.png'
import sunImg from '@/assets/sun.png'
import dogImg from '@/assets/dog.png'
import paimonImg from '@/assets/paimonn.png'
import moonImg from '@/assets/moon.png'
import chickenImg from '@/assets/checken.png'
import { ElMessage } from 'element-plus'
import { API_BASE_URL } from '@/services/config.js'
import authService from '@/services/authService.js'
import MeditationModal from './MeditationModal.vue'

const isHovered = ref(false)
const buttonPos = ref({ x: 20, y: 20 })

// 萌宠图片映射
const petImages = {
  rabbit: rabbitImg,
  mushroom: mushroomImg,
  sun: sunImg,
  dog: dogImg,
  paimon: paimonImg,
  moon: moonImg,
  chicken: chickenImg
}

// 当前萌宠ID - 使用ref而不是computed，这样可以响应式更新
const currentPetId = ref(localStorage.getItem('selectedPet') || 'mushroom')

// 当前萌宠图片
const currentPetImage = computed(() => {
  return petImages[currentPetId.value] || petImages.mushroom
})

// 当前宠物名称
const currentPetName = computed(() => {
  const petNames = {
    rabbit: '小兔子',
    mushroom: '小蘑菇',
    sun: '小太阳',
    dog: '小狗',
    paimon: '派蒙',
    moon: '小月亮',
    chicken: '小鸡'
  }
  return petNames[currentPetId.value] || petNames.mushroom
})

// 当前宠物角色
const currentPetRole = computed(() => {
  const petRoles = {
    rabbit: '你是一位可爱的小兔子，温柔活泼，喜欢胡萝卜，会用温暖的话语鼓励主人。',
    mushroom: '你是一位可爱的小蘑菇，温和友善，喜欢安静的环境，会用温柔的话语陪伴主人。',
    sun: '你是一位温暖的小太阳，充满正能量，喜欢阳光明媚的日子，会用积极的话语激励主人。',
    dog: '你是一位忠诚的小狗，活泼可爱，喜欢玩耍，会用热情的话语陪伴主人。',
    paimon: '你是一位可爱的派蒙，聪明机智，喜欢冒险，会用有趣的话语陪伴旅行者。',
    moon: '你是一位温柔的小月亮，宁静优雅，喜欢夜晚，会用温柔的话语安抚主人。',
    chicken: '你是一位可爱的小鸡，活泼可爱，喜欢啄食，会用温暖的话语鼓励主人。'
  }
  return petRoles[currentPetId.value] || petRoles.mushroom
})

// 窗口尺寸
const windowSize = ref({
  width: window.innerWidth,
  height: window.innerHeight
})

// 萌宠动画状态
const animationState = ref({
  mushroom: { scale: 1, rotation: 0 },
  rabbit: { translateX: 0, direction: 1 },
  sun: { brightness: 1, pulse: 1 },
  dog: { translateY: 0, direction: 1 },
  paimon: { bounce: 0, rotation: 0 },
  moon: { brightness: 1, pulse: 1 },
  chicken: { rotation: 0, isRolling: true }
})

// 动画定时器
let animationTimer = null

// 新增：当前时间相关
const currentTime = ref('')
let timeInterval = null



// 问候气泡相关
const showGreeting = ref(false)
const greetingText = ref('')
let greetingTimer = null
let hideTimer = null

// 提醒气泡相关
const showReminder = ref(false)
const reminderText = ref('')
let reminderTimer = null

// 每个萌宠的个性化问候语
const petGreetings = {
  rabbit: [
    '小兔子蹦蹦跳跳来啦！',
    '胡萝卜时间到啦~',
    '今天也要像兔子一样活力满满！',
    '摸摸耳朵，放松一下~',
    '小兔子陪着你学习/工作！',
    '跳一跳，心情会更好哦~',
    '胡萝卜味的问候！',
    '小兔子说：你最棒啦！',
    '耳朵竖起来，听你说话~',
    '小兔子给你一个温暖的抱抱~'
  ],
  mushroom: [
    '小蘑菇来陪你啦！',
    '记得休息哦~',
    '今天也要加油！',
    '喝点水吧~',
    '保持好心情！',
    '蘑菇陪着你~',
    '遇到问题可以截图哦！',
    '摸摸头，辛苦啦~',
    '午休时间到啦！',
    '今天学习/工作多久啦？',
    '伸个懒腰放松下~',
    '你笑起来超好看的！',
    '需要听个笑话吗？',
    '冷的话披件外套呀~',
    '进度条加载中...❤️',
    '星星和蘑菇都爱你~',
    '键盘声是努力的证明！',
    '悄悄告诉你：超棒的~',
    '充电五分钟，活力两小时！',
    '今天有好好吃饭吗？',
    '给你一朵小花花🌸',
    '明天会更好呢~'
  ],
  sun: [
    '小太阳来温暖你啦！',
    '阳光正好，心情也要好~',
    '像太阳一样发光发热！',
    '晒晒太阳，补充维生素D~',
    '小太阳给你满满的正能量！',
    '今天也是阳光明媚的一天~',
    '小太阳说：你是最亮的星！',
    '阳光洒满你的桌面~',
    '小太阳陪你度过美好时光~',
    '让阳光驱散所有阴霾~'
  ],
  dog: [
    '汪汪！小狗来陪你啦！',
    '摇摇尾巴，给你加油！',
    '小狗说：主人最棒！',
    '摸摸头，给你力量~',
    '小狗陪你一起努力！',
    '汪汪汪，休息时间到啦~',
    '小狗给你一个温暖的拥抱~',
    '今天也要像小狗一样开心！',
    '小狗说：你是最棒的！',
    '汪汪，给你鼓励~'
  ],
  paimon: [
    '派蒙来啦！',
    '派蒙说：你是最棒的旅行者！',
    '派蒙陪你一起冒险~',
    '派蒙给你加油打气！',
    '派蒙说：今天也要开心哦~',
    '派蒙陪你度过美好时光~',
    '派蒙给你一个温暖的抱抱~',
    '派蒙说：你是最棒的！',
    '派蒙陪你一起努力~',
    '派蒙给你满满的鼓励！'
  ],
  moon: [
    '小月亮来陪你啦！',
    '月光温柔，心情也要温柔~',
    '小月亮说：你是最亮的星！',
    '月光洒满你的桌面~',
    '小月亮陪你度过宁静时光~',
    '让月光驱散所有烦恼~',
    '小月亮给你一个温柔的拥抱~',
    '小月亮说：你是最棒的！',
    '小月亮陪你一起努力~',
    '小月亮给你满满的温柔~'
  ],
  chicken: [
    '小鸡来陪你啦！',
    '小鸡说：主人最棒！',
    '小鸡陪你一起学习/工作~',
    '小鸡给你加油打气！',
    '小鸡说：今天也要开心哦~',
    '小鸡陪你度过美好时光~',
    '小鸡给你一个温暖的抱抱~',
    '小鸡说：你是最棒的！',
    '小鸡陪你一起努力~',
    '小鸡给你满满的鼓励！'
  ]
}

// 获取当前萌宠的问候语
const getCurrentPetGreetings = computed(() => {
  return petGreetings[currentPetId.value] || petGreetings.mushroom
})

// 新增：更新时间函数
function updateTime() {
  const now = new Date()
  currentTime.value = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}



// 自动移动相关
const autoMoveInterval = ref(null)
const moveSpeed = ref(2) // 移动速度
const moveDirection = ref({ x: 1, y: 1 }) // 移动方向
const isAutoMoving = ref(true) // 是否正在自动移动
const isAnimating = ref(true) // 是否播放动画
const isTimeVisible = ref(true) // 是否显示时间

// 随机移动函数
const startAutoMove = () => {
  // 随机初始方向
  moveDirection.value = {
    x: Math.random() > 0.5 ? 1 : -1,
    y: Math.random() > 0.5 ? 1 : -1
  }
  
  autoMoveInterval.value = setInterval(() => {
    if (!isAutoMoving.value) return // 检查是否允许自动移动
    
    // 计算新位置
    let newX = buttonPos.value.x + (moveSpeed.value * moveDirection.value.x)
    let newY = buttonPos.value.y + (moveSpeed.value * moveDirection.value.y)
    
    // 边界检测
    const maxX = windowSize.value.width - 80
    const maxY = windowSize.value.height - 80
    
    // 碰到边界时改变方向
    if (newX <= 0 || newX >= maxX) {
      moveDirection.value.x *= -1
      newX = Math.max(0, Math.min(newX, maxX))
    }
    
    if (newY <= 0 || newY >= maxY) {
      moveDirection.value.y *= -1
      newY = Math.max(0, Math.min(newY, maxY))
    }
    
    // 更新位置
    buttonPos.value = { x: newX, y: newY }
    
    // 随机改变方向（增加随机性）
    if (Math.random() < 0.02) {
      moveDirection.value.x = Math.random() > 0.5 ? 1 : -1
      moveDirection.value.y = Math.random() > 0.5 ? 1 : -1
    }
    
  }, 30) // 每30毫秒移动一次
}

// 停止自动移动
const stopAutoMove = () => {
  if (autoMoveInterval.value) {
    clearInterval(autoMoveInterval.value)
    autoMoveInterval.value = null
  }
}

// 蘑菇动画：长大和旋转
const animateMushroom = () => {
  const state = animationState.value.mushroom
  state.scale = 1 + Math.sin(Date.now() * 0.003) * 0.1
  state.rotation = Math.sin(Date.now() * 0.002) * 5
}

// 兔子动画：左右移动
const animateRabbit = () => {
  const state = animationState.value.rabbit
  state.translateX = Math.sin(Date.now() * 0.005) * 8
  if (Math.abs(state.translateX) > 7) {
    state.direction *= -1
  }
}

// 太阳动画：变亮和脉冲
const animateSun = () => {
  const state = animationState.value.sun
  state.brightness = 1 + Math.sin(Date.now() * 0.004) * 0.3
  state.pulse = 1 + Math.sin(Date.now() * 0.006) * 0.2
}

// 小狗动画：上下移动
const animateDog = () => {
  const state = animationState.value.dog
  state.translateY = Math.sin(Date.now() * 0.008) * 6
  if (Math.abs(state.translateY) > 5) {
    state.direction *= -1
  }
}

// 派蒙动画：弹跳和旋转
const animatePaimon = () => {
  const state = animationState.value.paimon
  state.bounce = Math.sin(Date.now() * 0.007) * 0.15
  state.rotation = Math.sin(Date.now() * 0.003) * 8
}

// 月亮动画：变亮和脉冲（不会变暗）
const animateMoon = () => {
  const state = animationState.value.moon
  // 使用 Math.max 确保亮度
  state.brightness = Math.max(0.9, 0.9 + Math.sin(Date.now() * 0.004) * 0.1)
  state.pulse = 1 + Math.sin(Date.now() * 0.006) * 0.2
}

// 小鸡动画：顺时针翻滚，停一会儿循环（旋转慢一点）
const animateChicken = () => {
  const state = animationState.value.chicken
  const time = Date.now() * 0.001 // 转换为秒
  
  // 每6秒一个循环：4秒翻滚，2秒停止（旋转速度减半）
  const cycleTime = time % 6
  if (cycleTime < 4) {
    // 前4秒翻滚，每2秒转360度（速度减半）
    state.rotation = (cycleTime * 180) % 360
  } else {
    // 后2秒停止，保持最后的旋转角度
    state.rotation = 720 // 保持2圈后的角度
  }
}

// 启动萌宠动画
const startPetAnimation = () => {
  if (animationTimer) {
    clearInterval(animationTimer)
  }
  
  animationTimer = setInterval(() => {
    switch (currentPetId.value) {
      case 'mushroom':
        animateMushroom()
        break
      case 'rabbit':
        animateRabbit()
        break
      case 'sun':
        animateSun()
        break
      case 'dog':
        animateDog()
        break
      case 'paimon':
        animatePaimon()
        break
      case 'moon':
        animateMoon()
        break
      case 'chicken':
        animateChicken()
        break
    }
  }, 16) // 60fps
}

// 停止萌宠动画
const stopPetAnimation = () => {
  if (animationTimer) {
    clearInterval(animationTimer)
    animationTimer = null
  }
}



// 处理点击事件
const handleClick = () => {
  // 触发点击反馈动画
  triggerClickFeedback()
  
  // 更新萌宠状态
  updatePetStatus()
}

// 触发点击反馈动画
const triggerClickFeedback = () => {
  const types = ['heart', 'star', 'sparkle']
  const randomType = types[Math.floor(Math.random() * types.length)]
  
  clickFeedback.value = {
    isActive: true,
    type: randomType,
    position: { x: buttonPos.value.x + 40, y: buttonPos.value.y + 40 }
  }
  
  // 3秒后隐藏反馈
  setTimeout(() => {
    clickFeedback.value.isActive = false
  }, 3000)
}

// 更新萌宠状态
const updatePetStatus = () => {
  const now = Date.now()
  const timeSinceLastFed = now - petStatus.value.lastFed
  const timeSinceLastPlayed = now - petStatus.value.lastPlayed
  
  // 随时间降低心情和精力
  const hoursSinceLastFed = timeSinceLastFed / (1000 * 60 * 60)
  const hoursSinceLastPlayed = timeSinceLastPlayed / (1000 * 60 * 60)
  
  // 每小时降低1点心情和精力
  petStatus.value.mood = Math.max(0, petStatus.value.mood - hoursSinceLastPlayed * 0.1)
  petStatus.value.energy = Math.max(0, petStatus.value.energy - hoursSinceLastFed * 0.1)
  
  // 点击玩耍时提升心情
  petStatus.value.mood = Math.min(100, petStatus.value.mood + 5)
  petStatus.value.lastPlayed = now
}

// 萌宠喂食（已移至右键菜单）
// const feedPet = () => {
//   petStatus.value.energy = Math.min(100, petStatus.value.energy + 20)
//   petStatus.value.lastFed = Date.now()
//   
//   // 显示喂食反馈
//   ElMessage.success('萌宠吃饱了，精力满满！')
//   
//   // 触发喂食动画
//   triggerClickFeedback()
// }

// 萌宠玩耍（已移至右键菜单）
// const playWithPet = () => {
//   petStatus.value.mood = Math.min(100, petStatus.value.mood + 15)
//   petStatus.value.lastPlayed = Date.now()
//   
//   // 显示玩耍反馈
//   ElMessage.success('萌宠很开心，心情变好了！')
//   
//   // 触发玩耍动画
//   triggerClickFeedback()
// }





// 获取萌宠动画样式
const getPetAnimationStyle = () => {
  const state = animationState.value[currentPetId.value]
  if (!state) return {}
  
  switch (currentPetId.value) {
    case 'mushroom':
      return {
        transform: `scale(${state.scale}) rotate(${state.rotation}deg)`,
        transition: 'transform 0.1s ease-out'
      }
    case 'rabbit':
      return {
        transform: `translateX(${state.translateX}px)`,
        transition: 'transform 0.1s ease-out'
      }
    case 'sun':
      return {
        filter: `brightness(${state.brightness})`,
        transform: `scale(${state.pulse})`,
        transition: 'all 0.1s ease-out'
      }
    case 'dog':
      return {
        transform: `translateY(${state.translateY}px)`,
        transition: 'transform 0.1s ease-out'
      }
    case 'paimon':
      return {
        transform: `translateY(${state.bounce * 100}px) rotate(${state.rotation}deg)`,
        transition: 'transform 0.1s ease-out'
      }
    case 'moon':
      return {
        filter: `brightness(${state.brightness})`,
        transform: `scale(${state.pulse})`,
        transition: 'all 0.1s ease-out'
      }
    case 'chicken':
      return {
        transform: `rotate(${state.rotation}deg)`,
        transition: 'transform 0.1s ease-out'
      }
    default:
      return {}
  }
}

// 处理萌宠变化
const handlePetChange = (event) => {
  const { petId } = event.detail
  if (petImages[petId]) {
    // 更新当前宠物ID
    currentPetId.value = petId
    
    // 萌宠变化时，立即显示新的问候语
    showRandomGreeting()
    // 启动新萌宠的动画
    startPetAnimation()
    
    // 显示宠物变化提示
    const petNames = {
      rabbit: '小兔子',
      mushroom: '小蘑菇', 
      sun: '小太阳',
      dog: '小狗',
      paimon: '派蒙',
      moon: '小月亮',
      chicken: '小鸡'
    }
    ElMessage.success(`萌宠已更换为${petNames[petId] || '萌宠'}`)
  }
}

// 处理自动移动切换
const handleToggleAutoMove = (event) => {
  const { isAutoMoving: shouldAutoMove } = event.detail
  isAutoMoving.value = shouldAutoMove
  
  if (shouldAutoMove) {
    startAutoMove()
  } else {
    stopAutoMove()
  }
}

// 处理动画切换
const handleToggleAnimation = (event) => {
  const { isAnimating: shouldAnimate } = event.detail
  isAnimating.value = shouldAnimate
  
  if (shouldAnimate) {
    startPetAnimation()
  } else {
    stopPetAnimation()
  }
}

// 处理时间显示切换
const handleToggleTimeDisplay = (event) => {
  const { isTimeVisible: shouldShowTime } = event.detail
  isTimeVisible.value = shouldShowTime
}

function randomDelay() {
  // 使用设置中的问候间隔
  const interval = petSettings.value.greetingInterval * 1000
  return interval + Math.random() * (interval * 0.5) // 添加一些随机性
}

function showRandomGreeting() {
  const currentGreetings = getCurrentPetGreetings.value
  const selectedGreeting = currentGreetings[Math.floor(Math.random() * currentGreetings.length)]
  
  // 截断过长的问候语
  const truncateGreeting = (text, maxLength = 20) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }
  
  greetingText.value = truncateGreeting(selectedGreeting)
  showGreeting.value = true
  // 30秒后自动隐藏
  hideTimer = setTimeout(() => {
    showGreeting.value = false
    scheduleNextGreeting()
  }, 30000)
}

function scheduleNextGreeting() {
  greetingTimer = setTimeout(() => {
    showRandomGreeting()
  }, randomDelay())
}

// 提醒队列
const reminderQueue = ref([])
const activeReminders = ref([])

// 显示提醒气泡
const showReminderBubble = (text, id = null) => {
  const reminderId = id || Date.now()
  
  // 添加到队列
  reminderQueue.value.push({
    id: reminderId,
    text: text,
    timestamp: Date.now()
  })
  
  // 如果当前没有活跃提醒，立即显示
  if (activeReminders.value.length === 0) {
    processReminderQueue()
  }
  
  // 添加提醒动画效果
  const petElement = document.querySelector('.pet-button')
  if (petElement) {
    petElement.style.animation = 'reminder-pulse 0.5s ease-in-out'
    setTimeout(() => {
      petElement.style.animation = ''
    }, 500)
  }
}

// 处理提醒队列
const processReminderQueue = () => {
  if (reminderQueue.value.length === 0) return
  
  const reminder = reminderQueue.value.shift()
  activeReminders.value.push(reminder)
  
  // 5秒后移除提醒
  setTimeout(() => {
    const index = activeReminders.value.findIndex(r => r.id === reminder.id)
    if (index !== -1) {
      activeReminders.value.splice(index, 1)
    }
    
    // 处理下一个提醒
    if (reminderQueue.value.length > 0) {
      processReminderQueue()
    }
  }, 5000)
}

// 处理提醒事件
const handleReminderEvent = (event) => {
  const { aiResponse, reminderType, todo } = event.detail
  
  // 生成更个性化的提醒文本
  let shortText = ''
  const taskTitle = todo.value || todo.title || '任务'
  const priority = todo.priority || 'normal'
  
  // 截断过长的任务标题
  const truncateText = (text, maxLength = 15) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }
  
  const truncatedTitle = truncateText(taskTitle)
  
  // 根据提醒类型生成不同的文本
  const reminderTypeText = todo.reminderType || 'once'
  const repeatDaysText = todo.repeatDays && Array.isArray(todo.repeatDays) && todo.repeatDays.length > 0 
    ? ` (${todo.repeatDays.map(day => ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][day]).join('、')})`
    : ''
  
  switch (reminderType) {
    case 'reminder':
      if (priority === 'high') {
        shortText = `🔥 重要任务\n${truncatedTitle}`
      } else {
        shortText = `📝 任务提醒\n${truncatedTitle}`
      }
      // 添加提醒类型信息
      if (reminderTypeText === 'daily') {
        shortText += `\n每日提醒`
      } else if (reminderTypeText === 'weekly') {
        shortText += `\n每周提醒${repeatDaysText}`
      } else if (reminderTypeText === 'once' && todo.reminderDate) {
        const date = new Date(todo.reminderDate)
        shortText += `\n一次性提醒 ${date.toLocaleDateString('zh-CN')}`
      }
      break
    case 'deadline':
      shortText = `⏰ 即将到期\n${truncatedTitle}`
      break
    case 'overdue':
      shortText = `🚨 已超时\n${truncatedTitle}`
      break
    case 'morning':
      shortText = `🌅 早安提醒\n${truncatedTitle}`
      break
    case 'evening':
      shortText = `🌙 晚间提醒\n${truncatedTitle}`
      break
    default:
      shortText = `📋 任务提醒\n${truncatedTitle}`
  }
  
  // 为每个提醒生成唯一ID
  const reminderId = `reminder-${todo.id || todo._id}-${Date.now()}`
  showReminderBubble(shortText, reminderId)
}

// 萌宠状态
const petStatus = ref({
  mood: 100, // 心情值 (0-100)
  energy: 100, // 精力值 (0-100)
  lastFed: Date.now(), // 上次喂食时间
  lastPlayed: Date.now() // 上次玩耍时间
})

// 点击反馈状态
const clickFeedback = ref({
  isActive: false,
  type: 'heart', // 'heart', 'star', 'sparkle'
  position: { x: 0, y: 0 }
})

// 萌宠状态计算属性
const petStatusText = computed(() => {
  const mood = petStatus.value.mood
  const energy = petStatus.value.energy
  
  if (mood > 80 && energy > 80) return '非常开心'
  if (mood > 60 && energy > 60) return '心情不错'
  if (mood > 40 && energy > 40) return '一般般'
  if (mood > 20 && energy > 20) return '有点累'
  return '需要关心'
})

const petStatusColor = computed(() => {
  const avg = (petStatus.value.mood + petStatus.value.energy) / 2
  if (avg > 80) return 'text-green-500'
  if (avg > 60) return 'text-yellow-500'
  if (avg > 40) return 'text-orange-500'
  return 'text-red-500'
})

// 萌宠设置面板状态
const showSettings = ref(false)
const showRightClickMenu = ref(false)
const rightClickMenuPosition = ref({ x: 0, y: 0 })
const showPetInteractionMenu = ref(false)
const showCareMenu = ref(false)
const showCommandMenu = ref(false)
const showPetCompanionMenu = ref(false) // 新增：宠物陪伴菜单状态

// 冥想相关状态
const showMeditationModal = ref(false)

// 手动移动相关状态
const isManualMoveMode = ref(false)
const manualMoveListener = ref(null)
const petSettings = ref({
  autoMoveSpeed: 2,
  greetingInterval: 30,
  showStatus: true,
  showTime: true,
  enableAnimations: true
})

// 宠物道具和食物
const petItems = ref({
  food: [
    { id: 'carrot', name: '胡萝卜', count: 5 },
    { id: 'apple', name: '苹果', count: 3 },
    { id: 'fish', name: '小鱼干', count: 2 }
  ],
  toys: [
    { id: 'ball', name: '小球', count: 1 },
    { id: 'bone', name: '骨头', count: 1 },
    { id: 'feather', name: '羽毛', count: 2 }
  ]
})

// 显示右键菜单
const showRightClickMenuHandler = (event) => {
  event.preventDefault()
  event.stopPropagation()
  
  // 停止自动移动
  stopAutoMove()
  
  // 如果处于手动移动模式，退出手动移动模式
  if (isManualMoveMode.value) {
    stopManualMove()
  }
  
  // 计算菜单位置，避免超出屏幕边界
  const menuWidth = 200 // 菜单宽度
  const menuHeight = 300 // 菜单高度
  const padding = 10 // 边距
  
  let x = event.clientX
  let y = event.clientY
  
  // 检查右边界
  if (x + menuWidth > windowSize.value.width - padding) {
    x = windowSize.value.width - menuWidth - padding
  }
  
  // 检查下边界
  if (y + menuHeight > windowSize.value.height - padding) {
    y = windowSize.value.height - menuHeight - padding
  }
  
  // 确保不超出左边界和上边界
  x = Math.max(padding, x)
  y = Math.max(padding, y)
  
  rightClickMenuPosition.value = { x, y }
  showRightClickMenu.value = true
  
  // 点击其他地方关闭菜单
  setTimeout(() => {
    document.addEventListener('click', closeRightClickMenu)
  }, 0)
}

// 关闭右键菜单
const closeRightClickMenu = () => {
  // 关闭所有菜单
  showRightClickMenu.value = false
  showPetInteractionMenu.value = false
  showCareMenu.value = false
  showCommandMenu.value = false
  showPetCompanionMenu.value = false // 关闭宠物陪伴菜单
  document.removeEventListener('click', closeRightClickMenu)
  
  // 如果之前是自动移动状态，恢复自动移动
  if (isAutoMoving.value) {
    startAutoMove()
  }
}

// 显示萌宠互动菜单
const showPetInteraction = () => {
  // 关闭其他所有菜单
  showCareMenu.value = false
  showCommandMenu.value = false
  showPetInteractionMenu.value = true
}

// 显示照顾宠物菜单
const showCarePet = () => {
  // 关闭其他所有菜单
  showPetInteractionMenu.value = false
  showCommandMenu.value = false
  showCareMenu.value = true
}

// 显示指挥宠物菜单
const showCommandPet = () => {
  // 关闭其他所有菜单
  showPetInteractionMenu.value = false
  showCareMenu.value = false
  showCommandMenu.value = true
}

// 显示宠物陪伴菜单
const showPetCompanion = () => {
  // 关闭其他所有菜单
  showPetInteractionMenu.value = false
  showCareMenu.value = false
  showCommandMenu.value = false
  showPetCompanionMenu.value = true
}

// 开始冥想
const startMeditation = () => {
  showMeditationModal.value = true
  closeRightClickMenu()
}

// 关闭冥想弹窗
const closeMeditationModal = () => {
  showMeditationModal.value = false
}

// 更换宠物
const changePet = () => {
  // 跳转到宠物聊天页面进行选择
  window.location.href = '/chat'
  closeRightClickMenu()
}

// 与宠物对话
const chatWithPet = () => {
  // 跳转到宠物聊天页面
  window.location.href = '/chat'
  closeRightClickMenu()
}

// 跳转到待办事项
const goToTodoList = () => {
  // 跳转到待办事项页面
  window.location.href = '/'
  closeRightClickMenu()
}

// 喂养宠物
const feedPet = (foodItem) => {
  if (foodItem.count > 0) {
    foodItem.count--
    petStatus.value.energy = Math.min(100, petStatus.value.energy + 30)
    petStatus.value.lastFed = Date.now()
    
    ElMessage.success(`给${currentPetId.value === 'rabbit' ? '小兔子' : '萌宠'}喂了${foodItem.name}，精力满满！`)
    
    // 触发喂食动画
    triggerClickFeedback()
  } else {
    ElMessage.warning('食物不足，请完成日程安排获得更多食物！')
  }
}

// 与宠物玩耍
const playWithPet = (toyItem) => {
  if (toyItem.count > 0) {
    toyItem.count--
    petStatus.value.mood = Math.min(100, petStatus.value.mood + 25)
    petStatus.value.lastPlayed = Date.now()
    
    ElMessage.success(`用${toyItem.name}和${currentPetId.value === 'rabbit' ? '小兔子' : '萌宠'}玩耍，心情变好了！`)
    
    // 触发玩耍动画
    triggerClickFeedback()
  } else {
    ElMessage.warning('道具不足，请完成日程安排获得更多道具！')
  }
}

// 开始手动移动模式
const startManualMove = () => {
  isManualMoveMode.value = true
  stopAutoMove() // 停止自动移动
  
  // 添加点击监听器
  manualMoveListener.value = (e) => {
    // 确保点击的不是萌宠按钮本身，且不是右键点击
    if (e.target.closest('button') || e.button === 2) return
    
    // 计算新位置，考虑萌宠按钮的大小
    const newX = e.clientX - 40 // 萌宠按钮宽度的一半
    const newY = e.clientY - 40 // 萌宠按钮高度的一半
    
    // 确保按钮不会超出屏幕
    const maxX = windowSize.value.width - 80
    const maxY = windowSize.value.height - 80
    
    buttonPos.value = {
      x: Math.max(0, Math.min(newX, maxX)),
      y: Math.max(0, Math.min(newY, maxY))
    }
    
    // 移动完成后退出手动移动模式
    stopManualMove()
  }
  
  document.addEventListener('click', manualMoveListener.value)
  
  ElMessage.success('点击屏幕任意位置移动萌宠')
  closeRightClickMenu()
}

// 停止手动移动模式
const stopManualMove = () => {
  isManualMoveMode.value = false
  if (manualMoveListener.value) {
    document.removeEventListener('click', manualMoveListener.value)
    manualMoveListener.value = null
  }
  
  // 如果之前是自动移动状态，恢复自动移动
  if (isAutoMoving.value) {
    startAutoMove()
  }
}

// 控制宠物移动
const controlPetMovement = (action) => {
  switch (action) {
    case 'startMove':
      isAutoMoving.value = true
      startAutoMove()
      ElMessage.success('萌宠开始移动')
      break
    case 'stopMove':
      isAutoMoving.value = false
      stopAutoMove()
      ElMessage.success('萌宠停止移动')
      break
    case 'manualMove':
      startManualMove()
      break
    case 'startAnimation':
      isAnimating.value = true
      startPetAnimation()
      ElMessage.success('萌宠开始动画')
      break
    case 'stopAnimation':
      isAnimating.value = false
      stopPetAnimation()
      ElMessage.success('萌宠停止动画')
      break
    case 'showTime':
      isTimeVisible.value = true
      ElMessage.success('显示时间')
      break
    case 'hideTime':
      isTimeVisible.value = false
      ElMessage.success('隐藏时间')
      break
  }
  closeRightClickMenu()
}

// 显示设置面板
const toggleSettings = () => {
  showSettings.value = !showSettings.value
}

// 获取提醒气泡样式（支持多个提醒）
const getReminderBubbleStyle = (index) => {
  const baseStyle = {
    position: 'absolute',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '14px',
    lineHeight: '1.4',
    whiteSpace: 'normal',
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
    maxWidth: '350px',
    minWidth: '120px',
    zIndex: 1001 + index // 递增z-index避免重叠
  }

  // 计算垂直偏移，让多个提醒气泡垂直排列
  const verticalOffset = 60 + (index * 80) // 每个气泡间隔80px
  
  return {
    ...baseStyle,
    top: `${verticalOffset}px`,
    left: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '100%',
    right: buttonPos.value.x <= windowSize.value.width - 400 ? 'auto' : '100%',
    marginLeft: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '8px',
    marginRight: buttonPos.value.x <= windowSize.value.width - 400 ? '8px' : 'auto',
    backgroundColor: '#fef2f2',
    color: '#991b1b',
    border: '1px solid #fecaca',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    maxWidth: '350px',
    minWidth: '120px'
  }
}

// 获取气泡样式
const getBubbleStyle = (type) => {
  const baseStyle = {
    position: 'absolute',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '14px',
    lineHeight: '1.4',
    whiteSpace: 'normal',
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
    maxWidth: '350px',
    minWidth: '120px',
    zIndex: 1000
  }

  switch (type) {
    case 'time':
      return {
        ...baseStyle,
        top: '0',
        left: buttonPos.value.x > windowSize.value.width - 200 ? 'auto' : '100%',
        right: buttonPos.value.x <= windowSize.value.width - 200 ? 'auto' : '100%',
        marginLeft: buttonPos.value.x > windowSize.value.width - 200 ? 'auto' : '8px',
        marginRight: buttonPos.value.x <= windowSize.value.width - 200 ? '8px' : 'auto',
        backgroundColor: 'white',
        color: 'black',
        border: '1px solid #e5e7eb',
        fontSize: '12px',
        padding: '4px 8px',
        maxWidth: '200px',
        minWidth: '80px'
      }
    case 'greeting':
      return {
        ...baseStyle,
        top: '30px',
        left: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '100%',
        right: buttonPos.value.x <= windowSize.value.width - 400 ? 'auto' : '100%',
        marginLeft: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '8px',
        marginRight: buttonPos.value.x <= windowSize.value.width - 400 ? '8px' : 'auto',
        backgroundColor: 'white',
        color: '#374151',
        border: '1px solid #e5e7eb',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        fontSize: '16px',
        maxWidth: '350px',
        minWidth: '120px'
      }
    case 'reminder':
      return {
        ...baseStyle,
        top: '60px',
        left: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '100%',
        right: buttonPos.value.x <= windowSize.value.width - 400 ? 'auto' : '100%',
        marginLeft: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '8px',
        marginRight: buttonPos.value.x <= windowSize.value.width - 400 ? '8px' : 'auto',
        backgroundColor: '#fef2f2',
        color: '#991b1b',
        border: '1px solid #fecaca',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        maxWidth: '350px',
        minWidth: '120px',
        zIndex: 1001
      }
    case 'manual':
      return {
        ...baseStyle,
        top: '90px',
        left: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '100%',
        right: buttonPos.value.x <= windowSize.value.width - 400 ? 'auto' : '100%',
        marginLeft: buttonPos.value.x > windowSize.value.width - 400 ? 'auto' : '8px',
        marginRight: buttonPos.value.x <= windowSize.value.width - 400 ? '8px' : 'auto',
        backgroundColor: '#dbeafe',
        color: '#1e40af',
        border: '1px solid #93c5fd',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        maxWidth: '350px',
        minWidth: '120px'
      }
    case 'status':
      return {
        ...baseStyle,
        top: '50%',
        transform: 'translateY(-50%)',
        left: buttonPos.value.x < 300 ? '100%' : 'auto',
        right: buttonPos.value.x >= 300 ? '100%' : 'auto',
        marginLeft: buttonPos.value.x < 300 ? '8px' : 'auto',
        marginRight: buttonPos.value.x >= 300 ? '8px' : 'auto',
        backgroundColor: 'white',
        color: '#374151',
        border: '1px solid #e5e7eb',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        maxWidth: '350px',
        minWidth: '120px'
      }
    default:
      return baseStyle
  }
}

// 更新设置
const updateSettings = (key, value) => {
  petSettings.value[key] = value
  
  // 应用设置
  switch (key) {
    case 'autoMoveSpeed':
      moveSpeed.value = value
      break
    case 'greetingInterval':
      // 重新设置问候定时器
      if (greetingTimer) {
        clearTimeout(greetingTimer)
      }
      scheduleNextGreeting()
      break
    case 'showStatus':
      // 状态显示由hover控制，这里可以添加其他逻辑
      break
    case 'showTime':
      isTimeVisible.value = value
      break
    case 'enableAnimations':
      isAnimating.value = value
      if (value) {
        startPetAnimation()
      } else {
        stopPetAnimation()
      }
      break
  }
  
  // 保存设置到localStorage
  localStorage.setItem('petSettings', JSON.stringify(petSettings.value))
}

















onMounted(() => {
  // 初始化时间并设置定时器
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  
  // 启动自动移动
  startAutoMove()
  
  scheduleNextGreeting()
  
  // 定时更新萌宠状态（每分钟更新一次）
  setInterval(() => {
    updatePetStatus()
  }, 60000)
  
  // 监听萌宠变化事件
  window.addEventListener('petChanged', handlePetChange)
  
  // 监听提醒事件
  window.addEventListener('reminderSent', handleReminderEvent)
  
  // 监听自动移动切换事件
  window.addEventListener('toggleAutoMove', handleToggleAutoMove)
  
  // 监听动画切换事件
  window.addEventListener('toggleAnimation', handleToggleAnimation)
  
  // 监听时间显示切换事件
  window.addEventListener('toggleTimeDisplay', handleToggleTimeDisplay)
  
  // 监听窗口尺寸变化
  const handleResize = () => {
    windowSize.value = {
      width: window.innerWidth,
      height: window.innerHeight
    }
  }
  window.addEventListener('resize', handleResize)
  
  // 加载保存的萌宠选择
  const savedPet = localStorage.getItem('selectedPet')
  if (savedPet && petImages[savedPet]) {
    currentPetId.value = savedPet
  }
  
  // 加载萌宠设置
  const savedSettings = localStorage.getItem('petSettings')
  if (savedSettings) {
    try {
      const settings = JSON.parse(savedSettings)
      Object.assign(petSettings.value, settings)
      
      // 应用设置
      moveSpeed.value = petSettings.value.autoMoveSpeed
      isTimeVisible.value = petSettings.value.showTime
      isAnimating.value = petSettings.value.enableAnimations
    } catch (error) {
      console.error('加载萌宠设置失败:', error)
    }
  }
  
  // 启动萌宠动画
  startPetAnimation()
})

onUnmounted(() => {
  // 清除时间定时器
  clearInterval(timeInterval)
  
  // 停止自动移动
  stopAutoMove()
  
  // 停止手动移动模式
  stopManualMove()
  

  
  window.removeEventListener('petChanged', handlePetChange)
  window.removeEventListener('reminderSent', handleReminderEvent)
  window.removeEventListener('toggleAutoMove', handleToggleAutoMove)
  window.removeEventListener('toggleAnimation', handleToggleAnimation)
  window.removeEventListener('toggleTimeDisplay', handleToggleTimeDisplay)
  window.removeEventListener('resize', handleResize)
  stopPetAnimation()
  clearTimeout(greetingTimer)
  clearTimeout(hideTimer)
})
</script>

<template>
  <div>
    <button
      @click="handleClick"
      @contextmenu="showRightClickMenuHandler"
      @mouseenter="isHovered = true"
      @mouseleave="isHovered = false"
      class="fixed p-0 bg-transparent shadow-none border-none transition-all duration-300 z-50 cursor-pointer pet-button"
      :class="{ 'scale-110': isHovered }"
      :style="{
        left: `${buttonPos.x}px`,
        top: `${buttonPos.y}px`,
        width: '80px',
        height: '80px',
        boxShadow: isHovered ? '0 4px 16px rgba(0,0,0,0.15)' : 'none',
        border: 'none',
        background: 'transparent',
        padding: 0
      }"
    >
      <img 
        :src="currentPetImage" 
        :alt="currentPetId" 
        :style="getPetAnimationStyle()"
        style="width: 100%; height: 100%; object-fit: contain;" 
      />

      <!-- 时间显示 -->
      <div
        v-if="isTimeVisible"
        class="pet-bubble time-bubble"
        :style="getBubbleStyle('time')"
      >
        {{ currentTime }}
      </div>

      <!-- 问候气泡 -->
      <transition name="fade">
        <div
          v-if="showGreeting"
          class="pet-bubble greeting-bubble"
          :style="getBubbleStyle('greeting')"
        >
          {{ greetingText }}
        </div>
      </transition>
      
      <!-- 提醒气泡 -->
      <transition-group name="fade" tag="div">
        <div
          v-for="(reminder, index) in activeReminders"
          :key="reminder.id"
          class="pet-bubble reminder-bubble"
          :style="getReminderBubbleStyle(index)"
        >
          {{ reminder.text }}
        </div>
      </transition-group>
      
      <!-- 手动移动模式提示 -->
      <transition name="fade">
        <div
          v-if="isManualMoveMode"
          class="pet-bubble manual-move-bubble"
          :style="getBubbleStyle('manual')"
        >
          点击屏幕任意位置移动萌宠
        </div>
      </transition>
      
      <!-- 萌宠状态显示 -->
      <div
        v-if="isHovered && !showRightClickMenu"
        class="pet-bubble status-bubble"
        :style="getBubbleStyle('status')"
      >
        <div class="flex items-center space-x-2 mb-1">
          <span class="font-medium">状态:</span>
          <span :class="petStatusColor">{{ petStatusText }}</span>
        </div>
        <div class="text-xs space-y-1">
          <div class="flex items-center space-x-2">
            <span>心情:</span>
            <div class="w-16 bg-gray-200 rounded-full h-2">
              <div class="bg-green-500 h-2 rounded-full transition-all duration-300" :style="{ width: petStatus.mood + '%' }"></div>
            </div>
            <span class="text-xs">{{ Math.round(petStatus.mood) }}%</span>
          </div>
          <div class="flex items-center space-x-2">
            <span>精力:</span>
            <div class="w-16 bg-gray-200 rounded-full h-2">
              <div class="bg-blue-500 h-2 rounded-full transition-all duration-300" :style="{ width: petStatus.energy + '%' }"></div>
            </div>
            <span class="text-xs">{{ Math.round(petStatus.energy) }}%</span>
          </div>
        </div>
      </div>
    </button>

    <!-- 右键菜单 -->
    <div v-if="showRightClickMenu" 
         class="fixed z-50 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 min-w-48"
         :style="{
           left: `${rightClickMenuPosition.x}px`,
           top: `${rightClickMenuPosition.y}px`,
           maxHeight: '80vh',
           overflowY: 'auto'
         }"
         @click.stop>
      
      <!-- 一级菜单 -->
      <div v-if="!showPetInteractionMenu && !showCareMenu && !showCommandMenu && !showPetCompanionMenu" class="py-1">
        <button
          @click="showPetInteraction"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          萌宠互动
          <span class="ml-auto">▶</span>
        </button>
        <button
          @click="showPetCompanion"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          宠物陪伴
          <span class="ml-auto">▶</span>
        </button>
        <button
          @click="goToTodoList"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          待办事项
        </button>
      </div>

      <!-- 宠物陪伴二级菜单 -->
      <div v-if="showPetCompanionMenu" class="py-1">
        <div class="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
          宠物陪伴
        </div>
        <button
          @click="startMeditation"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          陪伴冥想
        </button>
        <button
          @click="chatWithPet"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          与宠物聊天
        </button>
        <button
          @click="showPetCompanionMenu = false"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-t border-gray-200 dark:border-gray-700"
        >
          返回
        </button>
      </div>

      <!-- 萌宠互动二级菜单 -->
      <div v-if="showPetInteractionMenu" class="py-1">
        <div class="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
          萌宠互动
        </div>
        <button
          @click="showCarePet"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          照顾宠物
          <span class="ml-auto">▶</span>
        </button>
        <button
          @click="showCommandPet"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          指挥宠物
          <span class="ml-auto">▶</span>
        </button>
        <button
          @click="changePet"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          更换宠物
        </button>
        <button
          @click="showPetInteractionMenu = false"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-t border-gray-200 dark:border-gray-700"
        >
          返回
        </button>
      </div>

      <!-- 照顾宠物三级菜单 -->
      <div v-if="showCareMenu" class="py-1">
        <div class="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
          照顾宠物
        </div>
        <div class="px-4 py-2 text-xs text-gray-500 dark:text-gray-400">
          食物 (完成日程获得)
        </div>
        <button
          v-for="food in petItems.food"
          :key="food.id"
          @click="feedPet(food)"
          :disabled="food.count <= 0"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{ food.name }}
          <span class="ml-auto text-xs text-gray-500">({{ food.count }})</span>
        </button>
        <div class="px-4 py-2 text-xs text-gray-500 dark:text-gray-400">
          道具 (完成日程获得)
        </div>
        <button
          v-for="toy in petItems.toys"
          :key="toy.id"
          @click="playWithPet(toy)"
          :disabled="toy.count <= 0"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{ toy.name }}
          <span class="ml-auto text-xs text-gray-500">({{ toy.count }})</span>
        </button>
        <button
          @click="showCareMenu = false; showPetInteractionMenu = true"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-t border-gray-200 dark:border-gray-700"
        >
          返回
        </button>
      </div>

      <!-- 指挥宠物三级菜单 -->
      <div v-if="showCommandMenu" class="py-1">
        <div class="px-4 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
          指挥宠物
        </div>
        <button
          v-if="!isAutoMoving"
          @click="controlPetMovement('startMove')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          开始移动
        </button>
        <button
          v-if="isAutoMoving"
          @click="controlPetMovement('stopMove')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          停止移动
        </button>
        <button
          @click="controlPetMovement('manualMove')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          手动移动
        </button>
        <button
          v-if="!isAnimating"
          @click="controlPetMovement('startAnimation')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          开始动画
        </button>
        <button
          v-if="isAnimating"
          @click="controlPetMovement('stopAnimation')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          停止动画
        </button>
        <button
          v-if="!isTimeVisible"
          @click="controlPetMovement('showTime')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          显示时间
        </button>
        <button
          v-if="isTimeVisible"
          @click="controlPetMovement('hideTime')"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          隐藏时间
        </button>
        <button
          @click="showCommandMenu = false; showPetInteractionMenu = true"
          class="flex items-center w-full px-4 py-2 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors border-t border-gray-200 dark:border-gray-700"
        >
          返回
        </button>
      </div>
    </div>

    <!-- 点击反馈动画 -->
    <transition name="feedback">
      <div
        v-if="clickFeedback.isActive"
        class="fixed pointer-events-none z-50 text-2xl animate-bounce"
        :style="{
          left: `${clickFeedback.position.x}px`,
          top: `${clickFeedback.position.y}px`,
          transform: 'translate(-50%, -50%)'
        }"
      >
        <span v-if="clickFeedback.type === 'heart'" class="text-red-500">♥</span>
        <span v-else-if="clickFeedback.type === 'star'" class="text-yellow-500">★</span>
        <span v-else-if="clickFeedback.type === 'sparkle'" class="text-purple-500">✦</span>
      </div>
    </transition>

    <!-- 萌宠设置面板 -->
    <transition name="fade">
      <div
        v-if="showSettings"
        class="fixed inset-0 z-40 bg-black bg-opacity-50 flex items-center justify-center"
        @click="showSettings = false"
      >
        <div
          class="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-md w-full mx-4"
          @click.stop
        >
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">萌宠设置</h3>
            <button
              @click="showSettings = false"
              class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>
          
          <div class="text-sm text-gray-600 dark:text-gray-400 mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            💡 提示：萌宠会自动移动，您可以通过导航栏的萌宠菜单来控制移动和动画。
          </div>

          <div class="space-y-4">
            <!-- 移动速度设置 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                移动速度: {{ petSettings.autoMoveSpeed }}
              </label>
              <input
                type="range"
                min="1"
                max="5"
                v-model="petSettings.autoMoveSpeed"
                @input="updateSettings('autoMoveSpeed', parseInt($event.target.value))"
                class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            
            <!-- 问候间隔设置 -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                问候间隔: {{ petSettings.greetingInterval }}秒
              </label>
              <input
                type="range"
                min="10"
                max="120"
                v-model="petSettings.greetingInterval"
                @input="updateSettings('greetingInterval', parseInt($event.target.value))"
                class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            
            <!-- 开关设置 -->
            <div class="space-y-3">
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="petSettings.showStatus"
                  @change="updateSettings('showStatus', $event.target.checked)"
                  class="mr-3"
                />
                <span class="text-sm text-gray-700 dark:text-gray-300">显示状态信息</span>
              </label>
              
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="petSettings.showTime"
                  @change="updateSettings('showTime', $event.target.checked)"
                  class="mr-3"
                />
                <span class="text-sm text-gray-700 dark:text-gray-300">显示时间</span>
              </label>
              
              <label class="flex items-center">
                <input
                  type="checkbox"
                  v-model="petSettings.enableAnimations"
                  @change="updateSettings('enableAnimations', $event.target.checked)"
                  class="mr-3"
                />
                <span class="text-sm text-gray-700 dark:text-gray-300">启用动画效果</span>
              </label>
            </div>
            
            <!-- 萌宠互动按钮 -->
            <div class="pt-4 border-t border-gray-200 dark:border-gray-700">
              <h4 class="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">萌宠互动</h4>
              <div class="text-sm text-gray-500 dark:text-gray-400">
                右键点击萌宠图标可以打开互动菜单，包括喂食、玩耍、更换宠物等功能。
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>

  <!-- 冥想弹窗 -->
  <MeditationModal
    :show="showMeditationModal"
    :currentPetImage="currentPetImage"
    :currentPetName="currentPetName"
    :currentPetRole="currentPetRole"
    @close="closeMeditationModal"
  />
</template>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}

.feedback-enter-active {
  transition: all 0.5s ease-out;
}

.feedback-enter-from {
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.5);
}

.feedback-enter-to {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}

.feedback-leave-active {
  transition: all 0.3s ease-in;
}

.feedback-leave-to {
  opacity: 0;
  transform: translate(-50%, -50%) scale(1.5) translateY(-20px);
}

/* 宠物气泡样式 */
.pet-bubble {
  position: absolute;
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
  line-height: 1.4;
  z-index: 1000;
}

.time-bubble {
  font-size: 12px;
  padding: 4px 8px;
}

.greeting-bubble {
  font-size: 16px;
  padding: 12px 16px;
}

.reminder-bubble {
  font-size: 14px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #ff6b6b, #ff8e8e);
  color: white;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
  animation: reminder-bounce 0.6s ease-out, reminder-glow 2s infinite;
  font-weight: 500;
  max-width: 350px;
  min-width: 120px;
  text-align: center;
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
}

.manual-move-bubble {
  font-size: 14px;
  padding: 8px 12px;
  animation: pulse 2s infinite;
  max-width: 350px;
  min-width: 120px;
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
}

.status-bubble {
  font-size: 14px;
  padding: 12px 16px;
  max-width: 350px;
  min-width: 120px;
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

@keyframes reminder-bounce {
  0% {
    transform: scale(0.3) translateY(20px);
    opacity: 0;
  }
  50% {
    transform: scale(1.1) translateY(-5px);
  }
  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

@keyframes reminder-glow {
  0%, 100% {
    box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
  }
  50% {
    box-shadow: 0 4px 20px rgba(255, 107, 107, 0.5);
  }
}

@keyframes reminder-pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

/* 确保文字不会竖排显示 */
.pet-bubble * {
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
}
</style>