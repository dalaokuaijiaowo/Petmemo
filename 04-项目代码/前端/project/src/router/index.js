import { createRouter, createWebHistory } from 'vue-router'
import TodoList from '../components/TodoList.vue'
import ChatPage from '../components/ChatPage.vue'
import Calendar from '../components/Calendar.vue'
import Stats from '../components/Stats.vue'
import HelpPage from '../components/HelpPage.vue'
import LoginPage from '../components/LoginPage.vue'
import UserProfile from '../components/UserProfile.vue'
import MembershipPage from '../components/MembershipPage.vue'
import authService from '../services/authService.js'

const routes = [
  {
    path: '/login',
    name: 'LoginPage',
    component: LoginPage,
    meta: { requiresGuest: true }
  },
  {
    path: '/',
    name: 'TodoList',
    component: TodoList,
    meta: { requiresAuth: true }
  },
  {
    path: '/chat',
    name: 'ChatPage',
    component: ChatPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/calendar',
    name: 'Calendar',
    component: Calendar,
    meta: { requiresAuth: true }
  },
  {
    path: '/stats',
    name: 'Stats',
    component: Stats,
    meta: { requiresAuth: true }
  },
  {
    path: '/help',
    name: 'HelpPage',
    component: HelpPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'UserProfile',
    component: UserProfile,
    meta: { requiresAuth: true }
  },
  {
    path: '/membership',
    name: 'MembershipPage',
    component: MembershipPage,
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const isAuthenticated = authService.isAuthenticated()
  
  // 需要认证的路由
  if (to.meta.requiresAuth && !isAuthenticated) {
    next('/login')
    return
  }
  
  // 访客页面（如登录页），已登录用户不能访问
  if (to.meta.requiresGuest && isAuthenticated) {
    next('/')
    return
  }
  
  next()
})

export default router 