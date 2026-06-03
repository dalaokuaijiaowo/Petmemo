import { API_BASE_URL } from './config.js'

class AuthService {
  constructor() {
    this.tokenKey = 'app_token'
    this.userKey = 'app_user'
  }

  // 获取存储的token
  getToken() {
    return localStorage.getItem(this.tokenKey) || this.getCookie(this.tokenKey)
  }

  // 设置token（同时存储到localStorage和cookie）
  setToken(token) {
    localStorage.setItem(this.tokenKey, token)
    this.setCookie(this.tokenKey, token, 7) // 7天过期
  }

  // 移除token
  removeToken() {
    localStorage.removeItem(this.tokenKey)
    localStorage.removeItem(this.userKey)
    this.deleteCookie(this.tokenKey)
    this.deleteCookie(this.userKey)
  }

  // 获取存储的用户信息
  getUser() {
    const userStr = localStorage.getItem(this.userKey) || this.getCookie(this.userKey)
    if (userStr) {
      try {
        return JSON.parse(userStr)
      } catch (e) {
        console.error('解析用户信息失败:', e)
        return null
      }
    }
    return null
  }

  // 设置用户信息
  setUser(user) {
    const userStr = JSON.stringify(user)
    localStorage.setItem(this.userKey, userStr)
    this.setCookie(this.userKey, userStr, 7)
  }

  // 检查是否已登录
  isAuthenticated() {
    const token = this.getToken()
    return !!token
  }

  // 获取认证请求头
  getAuthHeaders() {
    const token = this.getToken()
    return token ? { 'Authorization': `Bearer ${token}` } : {}
  }

  // 用户注册
  async register(userData) {
    try {
      const response = await fetch(`${API_BASE_URL}/user/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || '注册失败')
      }

      if (data.success && data.data) {
        this.setToken(data.data.token)
        this.setUser(data.data.user)
        return data  // 返回完整的响应数据，包含success字段
      } else {
        throw new Error(data.message || '注册失败')
      }
    } catch (error) {
      console.error('注册失败:', error)
      throw error
    }
  }

  // 用户登录
  async login(credentials) {
    try {
      const response = await fetch(`${API_BASE_URL}/user/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || '登录失败')
      }

      if (data.success && data.data) {
        this.setToken(data.data.token)
        this.setUser(data.data.user)
        return data  // 返回完整的响应数据，包含success字段
      } else {
        throw new Error(data.message || '登录失败')
      }
    } catch (error) {
      console.error('登录失败:', error)
      throw error
    }
  }

  // 用户登出
  logout() {
    this.removeToken()
    // 可以在这里添加向服务器发送登出请求的逻辑
    window.location.href = '/login'
  }

  // 获取用户详细信息
  async getUserProfile() {
    try {
      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        }
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          this.logout()
          throw new Error('登录已过期，请重新登录')
        }
        throw new Error(data.message || '获取用户信息失败')
      }

      if (data.success && data.data) {
        this.setUser(data.data.user)
        return data.data.user
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
      throw error
    }
  }

  // 更新用户信息
  async updateProfile(userData) {
    try {
      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          this.logout()
          throw new Error('登录已过期，请重新登录')
        }
        throw new Error(data.message || '更新用户信息失败')
      }

      if (data.success && data.data) {
        this.setUser(data.data.user)
        return data.data.user
      }
    } catch (error) {
      console.error('更新用户信息失败:', error)
      throw error
    }
  }

  // 修改密码
  async changePassword(passwordData) {
    try {
      const response = await fetch(`${API_BASE_URL}/user/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        },
        body: JSON.stringify(passwordData)
      })

      const data = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          this.logout()
          throw new Error('登录已过期，请重新登录')
        }
        throw new Error(data.message || '修改密码失败')
      }

      return data
    } catch (error) {
      console.error('修改密码失败:', error)
      throw error
    }
  }

  // 带认证的API请求封装
  async authenticatedFetch(url, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...this.getAuthHeaders(),
      ...(options.headers || {})
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      })

      // 如果是401未授权，自动登出
      if (response.status === 401) {
        this.logout()
        throw new Error('登录已过期，请重新登录')
      }

      return response
    } catch (error) {
      console.error('认证请求失败:', error)
      throw error
    }
  }

  // Cookie 操作方法
  setCookie(name, value, days) {
    let expires = ""
    if (days) {
      const date = new Date()
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000))
      expires = "; expires=" + date.toUTCString()
    }
    document.cookie = name + "=" + (value || "") + expires + "; path=/"
  }

  getCookie(name) {
    const nameEQ = name + "="
    const ca = document.cookie.split(';')
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i]
      while (c.charAt(0) === ' ') c = c.substring(1, c.length)
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
    }
    return null
  }

  deleteCookie(name) {
    document.cookie = name + "=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;"
  }
}

// 创建单例实例
const authService = new AuthService()

export default authService 