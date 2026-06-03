<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import rabbitImg from '@/assets/rabbit.png'
import mushroomImg from '@/assets/mushroom.png'
import sunImg from '@/assets/sun.png'
import dogImg from '@/assets/dog.png'
import paimonImg from '@/assets/paimonn.png'

const isHovered = ref(false)
const buttonPos = ref({ x: 20, y: 20 })
const dragStartPos = ref({ x: 0, y: 0 })
const dragDistance = ref(0)
const dragOffset = ref({ x: 0, y: 0 })

// 萌宠图片映射
const petImages = {
  rabbit: rabbitImg,
  mushroom: mushroomImg,
  sun: sunImg,
  dog: dogImg,
  paimon: paimonImg
}

// 当前萌宠ID
const currentPetId = ref('mushroom')

// 当前萌宠图片
const currentPetImage = computed(() => petImages[currentPetId.value] || mushroomImg)

// 萌宠动画状态
const animationState = ref({
  mushroom: { scale: 1, rotation: 0 },
  rabbit: { translateX: 0, direction: 1 },
  sun: { brightness: 1, pulse: 1 },
  dog: { translateY: 0, direction: 1 },
  paimon: { bounce: 0, rotation: 0 }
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

// 随机移动函数
const startAutoMove = () => {
  // 随机初始方向
  moveDirection.value = {
    x: Math.random() > 0.5 ? 1 : -1,
    y: Math.random() > 0.5 ? 1 : -1
  }
  
  autoMoveInterval.value = setInterval(() => {
    // 计算新位置
    let newX = buttonPos.value.x + (moveSpeed.value * moveDirection.value.x)
    let newY = buttonPos.value.y + (moveSpeed.value * moveDirection.value.y)
    
    // 边界检测
    const maxX = window.innerWidth - 80
    const maxY = window.innerHeight - 80
    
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

// 开始拖动按钮
const startDragging = (e) => {
  stopAutoMove() // 拖动时停止自动移动
  
  if (e.button !== 0) return // 只响应左键
  dragDistance.value = 0
  
  // 计算鼠标点击位置相对于按钮的偏移
  const rect = e.currentTarget.getBoundingClientRect()
  dragOffset.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  }
  
  dragStartPos.value = {
    x: e.clientX,
    y: e.clientY
  }
  
  document.addEventListener('mousemove', handleDrag)
  document.addEventListener('mouseup', stopDragging)
}

// 处理拖动
const handleDrag = (e) => {
  const dx = e.clientX - dragStartPos.value.x
  const dy = e.clientY - dragStartPos.value.y
  dragDistance.value = Math.sqrt(dx * dx + dy * dy)
  
  // 计算新位置，考虑鼠标点击位置的偏移
  const newX = e.clientX - dragOffset.value.x
  const newY = e.clientY - dragOffset.value.y
  
  // 确保按钮不会超出屏幕
  const maxX = window.innerWidth - 60
  const maxY = window.innerHeight - 60
  
  buttonPos.value = {
    x: Math.max(0, Math.min(newX, maxX)),
    y: Math.max(0, Math.min(newY, maxY))
  }
}

// 停止拖动
const stopDragging = (e) => {
  document.removeEventListener('mousemove', handleDrag)
  document.removeEventListener('mouseup', stopDragging)
  
  dragDistance.value = 0
  
  startAutoMove() // 拖动结束后恢复自动移动
}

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
    default:
      return {}
  }
}

// 处理萌宠变化
const handlePetChange = (event) => {
  const { petId } = event.detail
  if (petImages[petId]) {
    currentPetId.value = petId
    // 萌宠变化时，立即显示新的问候语
    showRandomGreeting()
    // 启动新萌宠的动画
    startPetAnimation()
  }
}

function randomDelay() {
  // 30~60秒之间随机
  return 30000 + Math.random() * 30000
}

function showRandomGreeting() {
  const currentGreetings = getCurrentPetGreetings.value
  greetingText.value = currentGreetings[Math.floor(Math.random() * currentGreetings.length)]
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

















onMounted(() => {
  // 初始化时间并设置定时器
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  
  // 启动自动移动
  startAutoMove()
  
  scheduleNextGreeting()
  
  // 监听萌宠变化事件
  window.addEventListener('petChanged', handlePetChange)
  
  // 加载保存的萌宠选择
  const savedPet = localStorage.getItem('selectedPet')
  if (savedPet && petImages[savedPet]) {
    currentPetId.value = savedPet
  }
  
  // 启动萌宠动画
  startPetAnimation()
})

onUnmounted(() => {
  // 清除时间定时器
  clearInterval(timeInterval)
  
  // 停止自动移动
  stopAutoMove()
  
  window.removeEventListener('petChanged', handlePetChange)
  stopPetAnimation()
  clearTimeout(greetingTimer)
  clearTimeout(hideTimer)
})
</script>

<template>
  <div>
    <button
      @mousedown="startDragging"
      @mouseenter="isHovered = true"
      @mouseleave="isHovered = false"
      class="fixed p-0 bg-transparent shadow-none border-none transition-all duration-300 z-50 cursor-move"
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
      
      <!-- 拖动提示 -->
      <div
        v-if="isHovered"
        class="pet-bubble drag-hint-bubble"
        style="
          position: absolute;
          right: 100%;
          margin-right: 8px;
          top: 50%;
          transform: translateY(-50%);
          background-color: #1f2937;
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 14px;
          white-space: normal;
          word-wrap: break-word;
          overflow-wrap: break-word;
          max-width: 200px;
          z-index: 1000;
        "
      >
        拖动移动位置
      </div>
      
      <!-- 时间显示 -->
      <div
        class="pet-bubble time-bubble"
        style="
          position: absolute;
          left: 100%;
          margin-left: 8px;
          top: 0;
          background-color: white;
          color: black;
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 12px;
          border: 1px solid #e5e7eb;
          white-space: normal;
          word-wrap: break-word;
          overflow-wrap: break-word;
          z-index: 1000;
        "
      >
        {{ currentTime }}
      </div>
      
      <!-- 问候气泡 -->
      <transition name="fade">
        <div
          v-if="showGreeting"
          class="pet-bubble greeting-bubble"
          style="
            position: absolute;
            left: 100%;
            margin-left: 8px;
            top: 30px;
            background-color: white;
            color: #374151;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 16px;
            border: 1px solid #e5e7eb;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            white-space: normal;
            word-wrap: break-word;
            overflow-wrap: break-word;
            max-width: 250px;
            z-index: 1000;
          "
        >
          {{ greetingText }}
        </div>
      </transition>
    </button>


  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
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

.drag-hint-bubble {
  font-size: 14px;
  padding: 8px 12px;
}

.time-bubble {
  font-size: 12px;
  padding: 4px 8px;
}

.greeting-bubble {
  font-size: 16px;
  padding: 12px 16px;
}

/* 确保文字不会竖排显示 */
.pet-bubble * {
  white-space: normal !important;
  word-wrap: break-word !important;
  overflow-wrap: break-word !important;
}
</style>