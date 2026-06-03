# 陪伴冥想功能实现

## 功能概述

在宠物浮窗的右键菜单中添加了"宠物陪伴"选项，包含"陪伴冥想"和"与宠物对话"两个子功能。其中"与宠物对话"从原来的"萌宠互动"中移动到了"宠物陪伴"中。

## 主要功能

### 1. 菜单结构调整

- **一级菜单**：萌宠互动、宠物陪伴、待办事项
- **宠物陪伴二级菜单**：陪伴冥想、与宠物对话

### 2. 陪伴冥想功能

#### 2.1 冥想模式

- **倒计时模式**：用户选择冥想时长（5、10、15、20、30、45 分钟），开始后倒计时，时间到自动结束
- **计时模式**：开始后计时，用户手动停止

#### 2.2 AI 智能指导

- **AI 建议**：打开冥想弹窗时，AI 根据宠物角色给出冥想时长建议
- **AI 指导**：冥想进行中，AI 根据宠物角色生成宁静放松的指导文字
- **AI 结束语**：冥想结束后，AI 关心用户休息情况

#### 2.3 宠物角色设定

支持所有宠物的角色设定：

- **小蘑菇**：温和友善，喜欢安静的环境
- **派蒙**：聪明机智，喜欢冒险
- **小兔子**：温柔活泼，喜欢胡萝卜
- **小太阳**：充满正能量，喜欢阳光明媚的日子
- **小狗**：活泼可爱，喜欢玩耍
- **小月亮**：宁静优雅，喜欢夜晚
- **小鸡**：活泼可爱，喜欢啄食

#### 2.4 宠物头像显示

- **AI 建议阶段**：显示当前宠物头像（64x64 像素）
- **冥想进行中**：显示大尺寸宠物头像（96x96 像素）并添加脉冲动画
- **冥想结束**：显示中等尺寸宠物头像（80x80 像素）

## 技术实现

### 1. 状态管理

```javascript
// 冥想相关状态
const showMeditationModal = ref(false);
const meditationMode = ref("countdown"); // 'countdown' 或 'timer'
const meditationDuration = ref(0); // 冥想时长（分钟）
const meditationTimeLeft = ref(0); // 剩余时间（秒）
const meditationElapsed = ref(0); // 已过时间（秒）
const isMeditating = ref(false);
const meditationTimer = ref(null);
const meditationAIResponse = ref("");
const meditationEndAIResponse = ref("");
const loadingAI = ref(false);
```

### 2. 核心函数

#### 2.1 开始冥想

```javascript
const startMeditation = async () => {
  showMeditationModal.value = true;
  closeRightClickMenu();
  await getMeditationDurationSuggestion();
};
```

#### 2.2 AI 建议获取

```javascript
const getMeditationDurationSuggestion = async () => {
  const selectedPetId = localStorage.getItem("selectedPet") || "mushroom";
  const currentRole = petRoles[selectedPetId];
  const prompt = `${currentRole}\n\n请你返回简短的话帮助用户选择冥想时长`;

  const response = await authService.authenticatedFetch(
    `${API_BASE_URL}/spark/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: prompt }),
    }
  );

  if (response.ok) {
    const result = await response.json();
    if (result.success && result.data && result.data.answer) {
      meditationAIResponse.value = result.data.answer;
    } else if (result.answer) {
      meditationAIResponse.value = result.answer;
    } else {
      meditationAIResponse.value = "请选择适合您的冥想时长";
    }
  }
};
```

#### 2.3 冥想计时控制

```javascript
const startMeditationTimer = async () => {
  isMeditating.value = true;

  if (meditationMode.value === "countdown") {
    meditationTimeLeft.value = meditationDuration.value * 60;
    meditationTimer.value = setInterval(() => {
      meditationTimeLeft.value--;
      if (meditationTimeLeft.value <= 0) {
        stopMeditationTimer();
        endMeditation().catch((error) => {
          console.error("结束冥想失败:", error);
        });
      }
    }, 1000);
  } else {
    meditationElapsed.value = 0;
    meditationTimer.value = setInterval(() => {
      meditationElapsed.value++;
    }, 1000);
  }

  await getMeditationGuidance();
};
```

#### 2.4 AI 指导生成

```javascript
const getMeditationGuidance = async () => {
  const currentRole = petRoles[selectedPetId];
  const prompt = `${currentRole}\n\n请用宠物的角色设定和固定的提示词让AI返回一段帮助用户宁静放松且符合宠物角色设定的话语`;

  const response = await authService.authenticatedFetch(
    `${API_BASE_URL}/spark/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: prompt }),
    }
  );

  if (response.ok) {
    const result = await response.json();
    if (result.success && result.data && result.data.answer) {
      meditationAIResponse.value = result.data.answer;
    } else if (result.answer) {
      meditationAIResponse.value = result.answer;
    } else {
      meditationAIResponse.value = "请放松身心，享受这段宁静时光";
    }
  }
};
```

#### 2.5 冥想结束处理

```javascript
const endMeditation = async () => {
  const currentRole = petRoles[selectedPetId];
  const duration =
    meditationMode.value === "countdown"
      ? meditationDuration.value
      : Math.floor(meditationElapsed.value / 60);

  const prompt = `${currentRole}\n\n刚刚用户在你的陪伴下进行了${duration}分钟的冥想休息，请关心一下用户休息的好不好`;

  const response = await authService.authenticatedFetch(
    `${API_BASE_URL}/spark/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question: prompt }),
    }
  );

  if (response.ok) {
    const result = await response.json();
    if (result.success && result.data && result.data.answer) {
      meditationEndAIResponse.value = result.data.answer;
    } else if (result.answer) {
      meditationEndAIResponse.value = result.answer;
    } else {
      meditationEndAIResponse.value = "冥想结束了，希望您感觉轻松愉快！";
    }
  }
};
```

### 3. UI 界面

#### 3.1 冥想弹窗结构

- **头部**：标题和关闭按钮
- **AI 建议区域**：显示 AI 的冥想时长建议和宠物头像
- **模式选择**：倒计时/计时模式切换
- **时长选择**：倒计时模式下的时长选择按钮
- **冥想进行中**：大计时器显示、AI 指导文字和宠物头像
- **冥想结束**：完成图标、AI 结束语和宠物头像
- **操作按钮**：开始/停止/关闭按钮

#### 3.2 样式特点

- 渐变背景和圆角设计
- 动画效果（脉冲、旋转加载）
- 响应式布局
- 深色模式支持
- 宠物头像显示（不同尺寸和动画效果）

### 4. 资源清理

```javascript
onUnmounted(() => {
  // 清理冥想定时器
  if (meditationTimer.value) {
    clearInterval(meditationTimer.value);
  }
});
```

## 使用流程

1. **打开冥想**：右键点击宠物图标 → 宠物陪伴 → 陪伴冥想
2. **选择模式**：倒计时模式或计时模式
3. **设置时长**：倒计时模式需要选择冥想时长
4. **开始冥想**：点击开始按钮，AI 生成指导文字
5. **冥想进行**：显示计时器和 AI 指导
6. **结束冥想**：倒计时自动结束或手动停止
7. **查看结果**：显示 AI 的关心话语

## 修复内容

### 1. API 接口调用修复

- **添加导入**：正确导入 `API_BASE_URL` 和 `authService`
- **请求格式**：确保使用正确的 `Content-Type: application/json` 头部
- **响应处理**：正确处理 API 响应的 `success` 和 `data` 字段
- **错误处理**：添加完整的错误处理和用户提示

### 2. 宠物头像功能

- **头像显示**：在冥想界面的各个阶段显示当前宠物头像
- **尺寸适配**：不同阶段使用不同尺寸的头像（64px、96px、80px）
- **动画效果**：冥想进行中头像添加脉冲动画
- **样式优化**：圆形头像、白色边框、阴影效果

### 3. 用户体验改进

- **加载状态**：显示 AI 加载状态
- **错误提示**：友好的错误信息提示
- **状态管理**：确保冥想状态正确重置和清理
- **响应式设计**：适配不同屏幕尺寸

## 注意事项

1. **API 调用**：所有 AI 功能都通过 `authService.authenticatedFetch` 调用后端接口
2. **错误处理**：包含完整的错误处理和用户提示
3. **状态管理**：确保冥想状态正确重置和清理
4. **用户体验**：提供加载状态和友好的交互反馈
5. **宠物头像**：根据当前选择的宠物显示对应的头像
