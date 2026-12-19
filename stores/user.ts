import { computed, ref, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import type { MockAuthSession, MockUserInfo } from '@/types/user'

const STORAGE_KEY = 'uni-starter-user'

interface PersistedUserState {
  token: string
  refreshToken: string
  userInfo: MockUserInfo | null
  roles: string[]
  permissions: string[]
}

function readPersistedState(): PersistedUserState {
  const empty: PersistedUserState = {
    token: '',
    refreshToken: '',
    userInfo: null,
    roles: [],
    permissions: [],
  }
  try {
    const stored = uni.getStorageSync(STORAGE_KEY)
    if (stored && typeof stored === 'object') {
      return { ...empty, ...(stored as PersistedUserState) }
    }
  } catch {
    // 忽略读取失败，使用默认空状态
  }
  return empty
}

export const useUserStore = defineStore('user', () => {
  const initial = readPersistedState()
  const token = shallowRef(initial.token)
  const refreshToken = shallowRef(initial.refreshToken)
  const userInfo = ref<MockUserInfo | null>(initial.userInfo)
  const roles = ref<string[]>(initial.roles)
  const permissions = ref<string[]>(initial.permissions)

  const isLogin = computed(() => Boolean(token.value))

  function setLoginSession(session: MockAuthSession) {
    token.value = session.token
    refreshToken.value = session.refreshToken ?? ''
    userInfo.value = session.userInfo
    roles.value = session.roles
    permissions.value = session.permissions
  }

  function setToken(newToken: string) {
    token.value = newToken
  }

  function setRefreshToken(newRefreshToken: string) {
    refreshToken.value = newRefreshToken
  }

  function setUserInfo(info: Partial<MockUserInfo>) {
    if (!userInfo.value) return
    userInfo.value = { ...userInfo.value, ...info }
  }

  function hasPermission(permission: string) {
    return permissions.value.includes(permission)
  }

  function logout() {
    token.value = ''
    refreshToken.value = ''
    userInfo.value = null
    roles.value = []
    permissions.value = []
  }

  watch(
    [token, refreshToken, userInfo, roles, permissions],
    () => {
      const state: PersistedUserState = {
        token: token.value,
        refreshToken: refreshToken.value,
        userInfo: userInfo.value,
        roles: roles.value,
        permissions: permissions.value,
      }
      try {
        uni.setStorageSync(STORAGE_KEY, state)
      } catch {
        // 持久化失败不影响内存状态
      }
    },
    { deep: true },
  )

  return {
    token,
    refreshToken,
    userInfo,
    roles,
    permissions,
    isLogin,
    setLoginSession,
    setToken,
    setRefreshToken,
    setUserInfo,
    hasPermission,
    logout,
  }
})
