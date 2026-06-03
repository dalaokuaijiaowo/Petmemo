// 提醒功能演示脚本
// 这个脚本展示了如何手动触发不同类型的提醒事件

console.log('🚀 开始演示提醒功能...');

// 模拟不同的任务数据
const demoTasks = [
  {
    id: 'task-1',
    value: '完成项目报告',
    title: '完成项目报告',
    priority: 'high',
    dueDate: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2小时后
    dueTime: '18:00',
    reminderType: 'once',
    reminderDate: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString().split('T')[0], // 1小时后
    reminderTime: '17:00',
    repeatDays: []
  },
  {
    id: 'task-2',
    value: '提交设计方案',
    title: '提交设计方案',
    priority: 'medium',
    dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1天前
    dueTime: '14:00',
    reminderType: 'daily',
    reminderDate: '', // 每日提醒不需要提醒日期
    reminderTime: '09:00',
    repeatDays: []
  },
  {
    id: 'task-3',
    value: '客户会议准备',
    title: '客户会议准备',
    priority: 'low',
    dueDate: new Date().toISOString(),
    dueTime: '10:00',
    reminderType: 'weekly',
    reminderDate: '', // 每周提醒不需要提醒日期
    reminderTime: '08:00',
    repeatDays: [1, 3, 5] // 周一、周三、周五
  }
];

// 模拟不同的宠物角色
const petRoles = {
  rabbit: '小兔子',
  mushroom: '小蘑菇',
  sun: '小太阳',
  dog: '小狗',
  paimon: '派蒙',
  moon: '小月亮',
  chicken: '小鸡'
};

// 演示函数
function demonstrateReminder(type, taskIndex = 0) {
  const task = demoTasks[taskIndex];
  const currentPet = localStorage.getItem('selectedPet') || 'mushroom';
  const petName = petRoles[currentPet] || '小蘑菇';
  
  // 生成AI回复消息
  let aiResponse = '';
  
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
  
  const reminderTypeText = getReminderTypeText(task.reminderType || 'once')
  const repeatDaysText = getRepeatDaysText(task.repeatDays)
  let reminderInfo = reminderTypeText
  
  // 根据提醒类型添加具体信息
  if (task.reminderType === 'once' && task.reminderDate) {
    const date = new Date(task.reminderDate)
    reminderInfo += ` ${date.toLocaleDateString('zh-CN')}`
  }
  
  if (task.reminderTime) {
    reminderInfo += ` ${task.reminderTime}`
  }
  
  reminderInfo += repeatDaysText
  
  switch (type) {
    case 'reminder':
      aiResponse = `${petName}提醒你：任务"${task.value}"需要注意了！${reminderInfo}，记得及时完成哦～`;
      break;
    case 'deadline':
      aiResponse = `${petName}提醒你：任务"${task.value}"即将到期了！请尽快处理～`;
      break;
    case 'overdue':
      aiResponse = `${petName}提醒你：任务"${task.value}"已经超时了！需要立即处理～`;
      break;
    case 'morning':
      aiResponse = `${petName}早安！新的一天开始了，记得查看任务"${task.value}"哦～`;
      break;
    case 'evening':
      aiResponse = `${petName}晚安！今天还有任务"${task.value}"没有完成，记得及时处理～`;
      break;
  }
  
  // 触发提醒事件
  const event = new CustomEvent('reminderSent', {
    detail: {
      aiResponse: aiResponse,
      reminderType: type,
      todo: task
    }
  });
  
  window.dispatchEvent(event);
  console.log(`✅ 已触发 ${type} 类型提醒:`, task.value);
}

// 演示所有类型的提醒
function demonstrateAllReminders() {
  console.log('🎭 开始演示所有类型的提醒...');
  
  // 延迟执行，让用户看到效果
  setTimeout(() => demonstrateReminder('reminder', 0), 1000);
  setTimeout(() => demonstrateReminder('deadline', 1), 3000);
  setTimeout(() => demonstrateReminder('overdue', 2), 5000);
  setTimeout(() => demonstrateReminder('morning', 0), 7000);
  setTimeout(() => demonstrateReminder('evening', 1), 9000);
  
  console.log('📅 提醒演示将在9秒内完成，请观察宠物图标和聊天界面的变化');
}

// 测试浏览器通知
function testBrowserNotifications() {
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification('测试通知', {
        body: '这是一个测试通知，用于验证提醒功能是否正常工作。',
        icon: '/favicon.ico',
        tag: 'demo-notification'
      });
      console.log('✅ 浏览器通知已发送');
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          console.log('✅ 通知权限已获得');
          testBrowserNotifications();
        } else {
          console.log('❌ 通知权限被拒绝');
        }
      });
    } else {
      console.log('❌ 通知权限被拒绝，无法发送通知');
    }
  } else {
    console.log('❌ 浏览器不支持通知功能');
  }
}

// 测试提醒功能
function testReminderSystem() {
  console.log('🧪 开始测试提醒系统...')
  
  // 创建一个测试待办事项
  const testTodo = {
    id: 'test-reminder-' + Date.now(),
    value: '测试提醒功能',
    reminderType: 'once',
    reminderDate: new Date().toISOString().split('T')[0], // 今天
    reminderTime: '16:30', // 设置为当前时间后1分钟
    repeatDays: []
  }
  
  console.log('📋 测试待办事项:', testTodo)
  
  // 模拟提醒检查
  const now = new Date()
  const reminderDateTime = new Date(`${testTodo.reminderDate}T${testTodo.reminderTime}`)
  const timeDiff = reminderDateTime.getTime() - now.getTime()
  
  console.log('⏰ 当前时间:', now.toISOString())
  console.log('🔔 提醒时间:', reminderDateTime.toISOString())
  console.log('⏱️ 时间差:', timeDiff, 'ms')
  
  if (timeDiff > 0 && timeDiff <= 300000) {
    console.log('✅ 提醒时间在5分钟内，应该触发提醒')
  } else if (timeDiff < 0) {
    console.log('⚠️ 提醒时间已过期')
  } else {
    console.log('⏳ 提醒时间还未到')
  }
  
  // 触发测试提醒
  console.log('🚀 触发测试提醒...')
  demonstrateReminder('reminder', 0)
  
  console.log('✅ 提醒系统测试完成')
}

// 导出演示函数到全局作用域
window.demonstrateReminder = demonstrateReminder;
window.demonstrateAllReminders = demonstrateAllReminders;
window.testBrowserNotifications = testBrowserNotifications;
window.testReminderSystem = testReminderSystem

console.log('🎉 提醒功能演示脚本已加载！');
console.log('📝 可用函数：');
console.log('  - demonstrateReminder(type, taskIndex) - 演示特定类型提醒');
console.log('  - demonstrateAllReminders() - 演示所有类型提醒');
console.log('  - testBrowserNotifications() - 测试浏览器通知');
console.log('  - testReminderSystem() - 测试提醒系统');
console.log('');
console.log('🔧 提醒类型：reminder, deadline, overdue, morning, evening');
console.log('📋 任务索引：0, 1, 2');
console.log('');
console.log('💡 示例：demonstrateReminder("reminder", 0)');
console.log('💡 测试：testReminderSystem()');

// 自动演示（可选）
// setTimeout(demonstrateAllReminders, 2000);
