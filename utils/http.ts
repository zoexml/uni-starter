import type { IResponse } from '@/types/index'
import { ResultEnum, ShowMessage } from '@/common/enum'
import { AUTH_MODE, REQUEST_TIMEOUT, SERVER_BASEURL } from '@/common/config'
import { dispatchMock, isMockMode } from '@/mocks/adapter'
import { useUserStore } from '@/stores'
import { beginLoading, endLoading, forceCloseLoading } from './loading'
import type { RequestLoadingOptions } from './loading'

const LOGIN_PAGE = '/pages/main/login/index'

export interface HttpRequestMeta {
  toast?: boolean
  authRole?: 'login' | 'refresh'
  loading?: boolean | string | RequestLoadingOptions
}

export interface HttpRequestConfig {
  meta?: HttpRequestMeta
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

function resolveLoadingOptions(meta: HttpRequestMeta): RequestLoadingOptions | undefined {
  const { loading } = meta
  if (!loading) return undefined
  if (loading === true) return {}
  if (typeof loading === 'string') return { title: loading }
  return loading
}

function getTokenHeader(meta: HttpRequestMeta): Record<string, string> {
  if (meta.authRole === 'login' || meta.authRole === 'refresh') return {}
  const store = useUserStore()
  return store.token ? { Authorization: `Bearer ${store.token}` } : {}
}

function showToast(title: string) {
  uni.showToast({ title, icon: 'none' })
}

async function redirectToLogin() {
  const store = useUserStore()
  store.logout()
  forceCloseLoading()
  await uni.reLaunch({ url: LOGIN_PAGE })
}

async function refreshTokenIfNeeded(): Promise<boolean> {
  if (AUTH_MODE !== 'double') return false
  const store = useUserStore()
  if (!store.refreshToken) return false

  try {
    const result = await request<{ token: string, refreshToken?: string }>('POST', '/auth/refresh', {
      refreshToken: store.refreshToken,
    }, { meta: { authRole: 'refresh', toast: false } })
    if (!result?.token) return false
    store.setToken(result.token)
    if (result.refreshToken) store.setRefreshToken(result.refreshToken)
    return true
  } catch {
    return false
  }
}

function unwrapResponse<T>(body: IResponse<T>, meta: HttpRequestMeta): T {
  const businessCode = Number(body.code)
  if (businessCode === ResultEnum.Success) {
    return body.data
  }
  if (meta.toast !== false) {
    showToast(body.message || '请求失败')
  }
  const error = new Error(body.message || '请求失败') as Error & { code?: number }
  error.code = businessCode
  throw error
}

async function doRequest<T>(method: HttpMethod, url: string, data?: Record<string, any>, meta: HttpRequestMeta = {}): Promise<T> {
  if (isMockMode()) {
    const mockBody = await dispatchMock(method, url, data)
    return unwrapResponse<T>(mockBody as IResponse<T>, meta)
  }

  return new Promise<T>((resolve, reject) => {
    uni.request({
      url: `${SERVER_BASEURL}${url}`,
      method,
      data,
      timeout: REQUEST_TIMEOUT,
      header: {
        'content-type': 'application/json',
        ...getTokenHeader(meta),
      },
      success: async (response) => {
        const statusCode = response.statusCode
        if (statusCode === ResultEnum.Unauthorized) {
          const refreshed = await refreshTokenIfNeeded()
          if (refreshed) {
            try {
              resolve(await doRequest<T>(method, url, data, meta))
            } catch (error) {
              reject(error)
            }
            return
          }
          await redirectToLogin()
          reject(new Error('Token expired'))
          return
        }
        if (statusCode < 200 || statusCode >= 300) {
          const message = ShowMessage(statusCode)
          if (meta.toast !== false) showToast(message)
          reject(new Error(`${message}：${response.errMsg ?? ''}`))
          return
        }
        try {
          resolve(unwrapResponse<T>(response.data as IResponse<T>, meta))
        } catch (error) {
          reject(error)
        }
      },
      fail: (error) => {
        if (meta.toast !== false) {
          showToast('网络异常，请检查连接后重试')
        }
        reject(new Error(error.errMsg || '网络请求失败'))
      },
    })
  })
}

async function request<T>(method: HttpMethod, url: string, data?: Record<string, any>, config: HttpRequestConfig = {}): Promise<T> {
  const meta = config.meta ?? {}
  const loadingOptions = resolveLoadingOptions(meta)
  if (loadingOptions) beginLoading(loadingOptions)

  try {
    return await doRequest<T>(method, url, data, meta)
  } finally {
    if (loadingOptions) endLoading()
  }
}

export const http = {
  Get<T>(url: string, options?: { params?: Record<string, any>, meta?: HttpRequestMeta }, config?: HttpRequestConfig) {
    const mergedConfig: HttpRequestConfig = { meta: { ...(config?.meta ?? {}), ...(options?.meta ?? {}) } }
    return request<T>('GET', url, options?.params, mergedConfig)
  },
  Post<T>(url: string, data?: Record<string, any>, config?: HttpRequestConfig) {
    return request<T>('POST', url, data, config)
  },
  Put<T>(url: string, data?: Record<string, any>, config?: HttpRequestConfig) {
    return request<T>('PUT', url, data, config)
  },
  Delete<T>(url: string, data?: Record<string, any>, config?: HttpRequestConfig) {
    return request<T>('DELETE', url, data, config)
  },
}
