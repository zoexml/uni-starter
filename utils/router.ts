import { shallowRef, computed } from 'vue'
/** 路由名称 → 页面路径映射（替代旧 uni-mini-router 的 name 路由） */
export const ROUTE_PATHS: Record<string, string> = {
  home: '/pages/main/index/index',
  discover: '/pages/main/discover/index',
  login: '/pages/main/login/index',
  message: '/pages/main/message/index',
  my: '/pages/main/my/index',
  about: '/pages/business/about/index',
  'agreement-detail': '/pages/business/agreement/detail',
  favorites: '/pages/business/favorites/index',
  search: '/pages/business/search/index',
  service: '/pages/business/service/index',
  settings: '/pages/business/settings/index',
  webview: '/pages/business/webview/index',
  example: '/pages/example/index',
  'example-avatar': '/pages/example/avatar/index',
  'example-bridge': '/pages/example/bridge/index',
  'example-demo': '/pages/example/demo/index',
  'example-form': '/pages/example/form/index',
  'example-loading': '/pages/example/loading/index',
  'example-privacy': '/pages/example/privacy/index',
  'example-tracker': '/pages/example/tracker/index',
  'example-upload': '/pages/example/upload/index',
}

const TABBAR_PATHS = [
  '/pages/main/index/index',
  '/pages/main/discover/index',
  '/pages/main/message/index',
  '/pages/main/my/index',
]

export interface RouteLocation {
  name?: string
  path?: string
  query?: Record<string, any>
  params?: Record<string, any>
}

function encodeQuery(query?: Record<string, any>) {
  if (!query) return ''
  const parts: string[] = []
  Object.keys(query).forEach((key) => {
    const value = query[key]
    if (value === undefined || value === null) return
    parts.push(`${key}=${encodeURIComponent(String(value))}`)
  })
  return parts.length ? `?${parts.join('&')}` : ''
}

export function resolveRoutePath(location: RouteLocation | string) {
  if (typeof location === 'string') return location
  if (location.name) return ROUTE_PATHS[location.name] ?? location.path ?? ''
  return location.path ?? ''
}

export function buildRouteUrl(location: RouteLocation | string) {
  const path = resolveRoutePath(location)
  const query = typeof location === 'string' ? undefined : (location.query ?? location.params)
  return `${path}${encodeQuery(query)}`
}

export function isTabbarPath(path: string) {
  return TABBAR_PATHS.includes(path.split('?')[0])
}

export function useRouter() {
  const push = (location: RouteLocation | string) => {
    const url = buildRouteUrl(location)
    if (isTabbarPath(url)) {
      return uni.switchTab({ url: url.split('?')[0] })
    }
    return uni.navigateTo({ url })
  }

  const pushTab = (location: RouteLocation | string) => {
    const url = buildRouteUrl(location)
    return uni.switchTab({ url: url.split('?')[0] })
  }

  const replace = (location: RouteLocation | string) => {
    const url = buildRouteUrl(location)
    if (isTabbarPath(url)) {
      return uni.switchTab({ url: url.split('?')[0] })
    }
    return uni.redirectTo({ url })
  }

  const back = () => {
    const pages = getCurrentPages()
    if (pages.length <= 1) {
      uni.switchTab({ url: '/pages/main/index/index' })
      return
    }
    uni.navigateBack()
  }

  return { push, pushTab, replace, back }
}

function currentPage() {
  const pages = getCurrentPages()
  return pages.length ? pages[pages.length - 1] : undefined
}

function parseQueryString(queryString?: string): Record<string, string> {
  if (!queryString) return {}
  const result: Record<string, string> = {}
  queryString.split('&').forEach((part) => {
    if (!part) return
    const index = part.indexOf('=')
    const key = index >= 0 ? part.slice(0, index) : part
    const value = index >= 0 ? part.slice(index + 1) : ''
    try {
      result[key] = decodeURIComponent(value)
    } catch {
      result[key] = value
    }
  })
  return result
}

export function useRoute() {
  const readPath = () => {
    const page = currentPage() as any
    const route = page?.route || page?.$page?.route || ''
    return route ? (route.startsWith('/') ? route : `/${route}`) : ''
  }

  const readQuery = () => {
    const page = currentPage() as any
    return page?.options || page?.$page?.options || {}
  }

  const query = shallowRef<Record<string, any>>(readQuery())
  const path = shallowRef(readPath())

  onLoad((options?: Record<string, any>) => {
    query.value = options || {}
    path.value = readPath()
  })

  const fullPath = computed(() => `${path.value}${encodeQuery(query.value)}`)

  return {
    get path() { return path.value },
    get fullPath() { return fullPath.value },
    get query() { return query.value },
    get params() { return query.value },
  }
}

// #ifdef H5
export function parseLocationQuery(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  return parseQueryString(window.location.search.replace(/^\?/, ''))
}
// #endif
