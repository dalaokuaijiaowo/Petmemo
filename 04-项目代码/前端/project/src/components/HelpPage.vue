<template>
  <div class="max-w-6xl mx-auto px-4 py-8">
    <!-- 头部 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <div class="flex items-center gap-4">
        <button
          @click="goBack"
          class="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <ArrowLeftIcon class="h-6 w-6" />
        </button>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">帮助中心</h2>
      </div>
    </div>

    <!-- 导航菜单 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="section in sections"
          :key="section.id"
          @click="activeSection = section.id"
          class="px-4 py-2 rounded-lg transition-colors"
          :class="activeSection === section.id 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'"
        >
          {{ section.title }}
        </button>
      </div>
    </div>

    <!-- 内容区域 -->
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <!-- 快速开始 -->
      <div v-if="activeSection === 'quickstart'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">快速开始</h3>
        
        <div class="space-y-4">
          <div class="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h4 class="font-medium text-blue-900 dark:text-blue-100 mb-2">🎯 应用简介</h4>
            <p class="text-blue-800 dark:text-blue-200">
              PetMemo 是一个集成了待办事项管理和 智能宠物 聊天功能的现代化应用，帮助您高效管理任务并与智能宠物交流。
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
              <h4 class="font-medium text-gray-900 dark:text-white mb-2">📋 待办事项管理</h4>
              <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <li>• 创建、编辑、删除待办事项</li>
                <li>• 设置优先级和截止时间</li>
                <li>• 分类管理和筛选</li>
                <li>• 数据统计和可视化</li>
              </ul>
            </div>
            
            <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
              <h4 class="font-medium text-gray-900 dark:text-white mb-2">🤖 智能宠物 助手</h4>
              <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <li>• 智能对话和问答</li>
                <li>• 图像识别和分析</li>
                <li>• 任务提醒和建议</li>
                <li>• 个性化助手设置</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- 待办事项使用指南 -->
      <div v-if="activeSection === 'todos'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">待办事项使用指南</h3>
        
        <div class="space-y-6">
          <!-- 添加待办事项 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">➕ 添加待办事项</h4>
            <ol class="text-sm text-gray-600 dark:text-gray-400 space-y-2 ml-4">
              <li>1. 点击主页面的"添加"按钮</li>
              <li>2. 填写待办事项内容（必填）</li>
              <li>3. 设置截止日期和时间（可选）</li>
              <li>4. 选择优先级：高/中/低</li>
              <li>5. 输入分类标签</li>
              <li>6. 设置提醒时间（可选）</li>
              <li>7. 点击"添加"保存</li>
            </ol>
          </div>

          <!-- 管理待办事项 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">📝 管理待办事项</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">编辑任务</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 点击任务右侧的编辑按钮</li>
                  <li>• 修改任务内容和设置</li>
                  <li>• 点击"保存"完成编辑</li>
                </ul>
              </div>
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">完成任务</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 点击任务前的复选框</li>
                  <li>• 任务会自动标记为完成</li>
                  <li>• 可在筛选中选择"已完成"查看</li>
                </ul>
              </div>
            </div>
          </div>

          <!-- 筛选和排序 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">🔍 筛选和排序</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">筛选选项</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 状态：全部/进行中/已完成</li>
                  <li>• 优先级：全部/高/中/低</li>
                  <li>• 分类：按任务分类筛选</li>
                  <li>• 逾期：只显示逾期任务</li>
                </ul>
              </div>
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">排序规则</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 未完成任务优先显示</li>
                  <li>• 按优先级排序（高→中→低）</li>
                  <li>• 按截止时间排序</li>
                  <li>• 支持手动拖拽排序</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 统计功能 -->
      <div v-if="activeSection === 'stats'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">统计功能说明</h3>
        
        <div class="space-y-6">
          <!-- 基础统计 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">📊 基础统计</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">总体数据</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 总待办事项数量</li>
                  <li>• 已完成任务数量</li>
                  <li>• 进行中任务数量</li>
                  <li>• 逾期任务数量</li>
                  <li>• 总体完成率</li>
                </ul>
              </div>
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">效率指标</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 本月效率百分比</li>
                  <li>• 连续完成天数</li>
                  <li>• 平均完成时间</li>
                  <li>• 今日完成率</li>
                </ul>
              </div>
            </div>
          </div>

          <!-- 可视化图表 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">📈 可视化图表</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">图表类型</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 优先级分布饼图</li>
                  <li>• 完成趋势柱状图</li>
                  <li>• 时间分布雷达图</li>
                  <li>• 效率指标仪表盘</li>
                </ul>
              </div>
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">数据导出</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• JSON格式数据导出</li>
                  <li>• 包含完整统计信息</li>
                  <li>• 自动生成文件名</li>
                  <li>• 一键下载功能</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 智能宠物助手 -->
      <div v-if="activeSection === '智能宠物'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">智能宠物 助手使用指南</h3>
        
        <div class="space-y-6">
          <!-- 基本功能 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">💬 基本对话</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 在聊天界面输入问题或指令</li>
              <li>• 智能宠物助手会智能回复并提供建议</li>
              <li>• 支持连续对话，保持上下文</li>
              <li>• 可设置智能宠物助手的角色和个性</li>
            </ul>
          </div>

          <!-- 图像识别 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">🖼️ 图像识别</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 上传图片进行智能宠物分析</li>
              <li>• 支持多种图片格式</li>
              <li>• 智能宠物会描述图片内容</li>
              <li>• 可基于图片内容进行对话</li>
            </ul>
          </div>

          <!-- 任务集成 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">🔗 任务集成</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 智能宠物助手会接收任务提醒</li>
              <li>• 智能分析和建议任务管理</li>
              <li>• 提供个性化的任务建议</li>
              <li>• 帮助优化工作流程</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- 日历功能 -->
      <div v-if="activeSection === 'calendar'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">日历功能说明</h3>
        
        <div class="space-y-6">
          <!-- 月历视图 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">📅 月历视图</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 清晰展示待办事项的截止日期</li>
              <li>• 不同颜色圆点表示不同优先级</li>
              <li>• 红色圆点：逾期任务</li>
              <li>• 橙色圆点：高优先级任务</li>
              <li>• 黄色圆点：中优先级任务</li>
              <li>• 绿色圆点：低优先级任务</li>
            </ul>
          </div>

          <!-- 日期详情 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">📋 日期详情</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 点击日期查看当天的所有待办事项</li>
              <li>• 显示任务标题、优先级和状态</li>
              <li>• 可直接在日历中完成任务</li>
              <li>• 支持快速添加新任务</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- 提醒系统 -->
      <div v-if="activeSection === 'reminders'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">提醒系统说明</h3>
        
        <div class="space-y-6">
          <!-- 提醒类型 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">⏰ 提醒类型</h4>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">定时提醒</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 基于设定的提醒时间</li>
                  <li>• 可自定义提醒时间</li>
                  <li>• 支持重复提醒</li>
                </ul>
              </div>
              <div>
                <h5 class="font-medium text-gray-800 dark:text-gray-200 mb-2">截止提醒</h5>
                <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <li>• 任务即将到期提醒</li>
                  <li>• 默认1小时内到期提醒</li>
                  <li>• 逾期任务持续提醒</li>
                </ul>
              </div>
            </div>
          </div>

          <!-- 通知方式 -->
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-3">🔔 通知方式</h4>
            <ul class="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <li>• 浏览器桌面通知</li>
              <li>• 智能宠物助手聊天提醒</li>
              <li>• 页面内提醒提示</li>
              <li>• 支持通知权限管理</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- 常见问题 -->
      <div v-if="activeSection === 'faq'" class="space-y-6">
        <h3 class="text-xl font-semibold text-gray-900 dark:text-white">常见问题</h3>
        
        <div class="space-y-4">
          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-2">Q: 如何备份我的待办事项数据？</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400">
              A: 您可以在统计页面点击"导出数据"按钮，将数据以JSON格式下载到本地保存。
            </p>
          </div>

          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-2">Q: 如何设置智能宠物助手的角色？</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400">
              A: 在智能宠物助手页面，您可以点击设置按钮来配置助手的角色、个性和行为模式。
            </p>
          </div>

          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-2">Q: 为什么我的提醒没有收到？</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400">
              A: 请检查浏览器是否允许了通知权限，并确保应用在后台运行时没有被阻止。
            </p>
          </div>

          <div class="border border-gray-200 dark:border-gray-700 p-4 rounded-lg">
            <h4 class="font-medium text-gray-900 dark:text-white mb-2">Q: 如何批量管理待办事项？</h4>
            <p class="text-sm text-gray-600 dark:text-gray-400">
              A: 您可以使用筛选功能选择特定类型的任务，然后进行批量操作如标记完成或删除。
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ArrowLeftIcon } from '@heroicons/vue/24/outline'
import { useRouter } from 'vue-router'

const router = useRouter()

// 当前激活的章节
const activeSection = ref('quickstart')

// 章节列表
const sections = [
  { id: 'quickstart', title: '快速开始' },
  { id: 'todos', title: '待办事项' },
  { id: 'stats', title: '统计功能' },
  { id: '智能宠物', title: '智能宠物助手' },
  { id: 'calendar', title: '日历功能' },
  { id: 'reminders', title: '提醒系统' },
  { id: 'faq', title: '常见问题' }
]

// 返回主页
const goBack = () => {
  router.push('/')
}
</script>

<style scoped>
/* 可以添加自定义样式 */
</style>
