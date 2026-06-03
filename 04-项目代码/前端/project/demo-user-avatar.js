// 用户头像功能演示脚本
// 这个脚本展示了如何在聊天界面中使用用户头像

console.log('🚀 开始演示用户头像功能...');

// 模拟用户头像数据
const demoUserAvatars = {
  default: null, // 默认图标
  custom1: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjMDA3YmZmIi8+CjxjaXJjbGUgY3g9IjUwIiBjeT0iMzUiIHI9IjE1IiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMTAgODBDMTAgNjAgMjAgNDAgNTAgNDBDODAgNDAgOTAgNjAgOTAgODBIMTBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K', // 蓝色头像
  custom2: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjZGYyNzJmIi8+CjxjaXJjbGUgY3g9IjUwIiBjeT0iMzUiIHI9IjE1IiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMTAgODBDMTAgNjAgMjAgNDAgNTAgNDBDODAgNDAgOTAgNjAgOTAgODBIMTBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K', // 红色头像
  custom3: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjMTBjNzU3Ii8+CjxjaXJjbGUgY3g9IjUwIiBjeT0iMzUiIHI9IjE1IiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMTAgODBDMTAgNjAgMjAgNDAgNTAgNDBDODAgNDAgOTAgNjAgOTAgODBIMTBaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K'  // 绿色头像
};

// 演示函数
function demonstrateUserAvatar(avatarType) {
  const avatarSrc = demoUserAvatars[avatarType];
  
  console.log(`🎭 演示用户头像类型: ${avatarType}`);
  console.log(`📸 头像源: ${avatarSrc ? '自定义头像' : '默认图标'}`);
  
  // 模拟触发聊天消息
  const event = new CustomEvent('userAvatarDemo', {
    detail: {
      avatarType: avatarType,
      avatarSrc: avatarSrc,
      message: `这是使用${avatarType}头像的测试消息`
    }
  });
  
  window.dispatchEvent(event);
  console.log('✅ 用户头像演示事件已触发');
}

// 演示所有头像类型
function demonstrateAllAvatars() {
  console.log('🎭 开始演示所有头像类型...');
  
  // 延迟执行，让用户看到效果
  setTimeout(() => demonstrateUserAvatar('default'), 1000);
  setTimeout(() => demonstrateUserAvatar('custom1'), 3000);
  setTimeout(() => demonstrateUserAvatar('custom2'), 5000);
  setTimeout(() => demonstrateUserAvatar('custom3'), 7000);
  
  console.log('📅 头像演示将在7秒内完成，请观察聊天界面的变化');
}

// 测试头像加载
function testAvatarLoading() {
  console.log('🔄 测试头像加载功能...');
  
  // 模拟头像加载成功
  console.log('✅ 头像加载成功');
  
  // 模拟头像加载失败
  console.log('❌ 头像加载失败，回退到默认图标');
  
  // 模拟网络错误
  console.log('🌐 网络错误，使用默认图标');
}

// 导出演示函数到全局作用域
window.demonstrateUserAvatar = demonstrateUserAvatar;
window.demonstrateAllAvatars = demonstrateAllAvatars;
window.testAvatarLoading = testAvatarLoading;

console.log('🎉 用户头像功能演示脚本已加载！');
console.log('📝 可用函数：');
console.log('  - demonstrateUserAvatar(type) - 演示特定头像类型');
console.log('  - demonstrateAllAvatars() - 演示所有头像类型');
console.log('  - testAvatarLoading() - 测试头像加载功能');
console.log('');
console.log('🔧 头像类型：default, custom1, custom2, custom3');
console.log('');
console.log('💡 示例：demonstrateUserAvatar("custom1")');

// 自动演示（可选）
// setTimeout(demonstrateAllAvatars, 2000);

