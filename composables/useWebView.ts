import { IS_DEV } from '@/common/config'
import { shallowRef, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useUserStore } from '@/stores'
import { isTabbarPath, switchToHomeTab } from '@/tabbar/config'
import { useRoute } from '@/utils/router'

export const WEBVIEW_BRIDGE_SOURCE = 'uni-starter-webview'
export const WEBVIEW_BRIDGE_VERSION = 1
export const WEBVIEW_PAGE_PATH = '/pages/business/webview/index'
export const WEBVIEW_INIT_QUERY_KEY = '__uniStarterBridge'
/** 桥接日志保留条数，避免长时间停留后无限增长 */
const BRIDGE_LOG_MAX = 30

export const WEBVIEW_BRIDGE_METHODS = [
  'setTitle',
  'close',
  'navigate',
  'share',
  'getToken',
  'getUserInfo',
  'getEnv',
] as const

export type WebViewBridgeMethod = (typeof WEBVIEW_BRIDGE_METHODS)[number]

export interface WebViewAccessRule {
  bridgeMethods: readonly WebViewBridgeMethod[]
  hosts: readonly string[]
  id: string
  pathPattern?: string
  requiresAuth?: boolean
  title?: string
}

export interface OpenWebViewOptions {
  title?: string
  url: string
  /** 传入 1 时容器页展示桥接环境与调用日志面板 */
  debug?: boolean
}

/** 桥接调用日志条目，用于调试面板与示例页展示 */
export interface BridgeLogEntry {
  id: string
  method: string
  params?: Record<string, unknown>
  status: 'success' | 'error'
  errorCode?: string
  errorMessage?: string
  time: number
}

export interface WebViewRouteLocation {
  name: 'webview'
  params: Record<string, string>
}

export interface WebViewBridgePayload {
  id: string
  method: WebViewBridgeMethod
  params: Record<string, unknown>
  source: string
  version: number
}

export interface WebViewInitUserInfo {
  avatar?: string
  name?: string
  nickname?: string
  orgName?: string
  phone?: string
  roleName?: string
}

export interface NormalizedWebViewUrl {
  hostname: string
  href: string
  origin: string
  pathname: string
  protocol: string
  search: string
  toString: () => string
}

interface ResolveWebViewAccessOptions {
  isDev: boolean
  isLoggedIn: boolean
  rules: readonly WebViewAccessRule[]
}

interface ResolveWebViewAccessResult {
  allowed: boolean
  code?: 'AUTH_REQUIRED' | 'INVALID_URL' | 'UNSUPPORTED_PROTOCOL' | 'URL_NOT_ALLOWED'
  rule?: WebViewAccessRule
  url?: NormalizedWebViewUrl
}

interface NormalizePayloadResult {
  error?: {
    code: 'INVALID_PAYLOAD'
    message: string
  }
  ok: boolean
  value?: WebViewBridgePayload
}

interface BuildWebViewInitContextOptions {
  bridgeMethods: readonly WebViewBridgeMethod[]
  isLogin: boolean
  platform: string
  route: string
  token?: string
  userInfo?: WebViewInitUserInfo | null
}

interface ParseWebViewRouteQueryResult {
  title?: string
  url: string
}

interface WebViewRouteLike {
  params?: Record<string, unknown>
  query?: Record<string, unknown>
}

const httpProtocols = ['http:', 'https:'] as const
const maskedPhonePattern = /^(\d{3})\d+(\d{4})$/
const protocolPattern = /^([a-z][a-z\d+.-]*:)/i

// Public WebView container defaults. Put stricter business rules before the wildcard rule when needed.
export const DEFAULT_WEBVIEW_ACCESS_RULES: readonly WebViewAccessRule[] = [
  {
    bridgeMethods: ['setTitle', 'close', 'navigate', 'getEnv'],
    hosts: ['localhost', '127.0.0.1'],
    id: 'local-dev',
    pathPattern: '/**',
    requiresAuth: false,
    title: '本地调试页',
  },
  {
    bridgeMethods: ['setTitle', 'close', 'navigate', 'getEnv'],
    hosts: ['*'],
    id: 'public-webview',
    pathPattern: '/**',
    requiresAuth: false,
    title: '网页容器',
  },
] as const

const isAllowedMethod = (value: string): value is WebViewBridgeMethod => {
  return WEBVIEW_BRIDGE_METHODS.includes(value as WebViewBridgeMethod)
}

const isAllowedProtocol = (protocol: string, isDev: boolean) => {
  if (protocol === 'https:') return true
  return isDev && httpProtocols.includes(protocol as (typeof httpProtocols)[number])
}

const escapeRegExp = (value: string) => {
  return value.replaceAll(/[|\\{}()[\]^$+?.]/g, '\\$&')
}

const toPathRegExp = (pattern?: string) => {
  const source = pattern || '/**'
  const normalized = source.startsWith('/') ? source : `/${source}`
  const escaped = normalized
    .split('**')
    .map(part => part.split('*').map(segment => escapeRegExp(segment)).join('[^/]*'))
    .join('.*')

  return new RegExp(`^${escaped}$`)
}

const normalizeHostPattern = (hostPattern: string) => {
  const value = hostPattern.trim().toLowerCase().replace(/\.+$/, '')

  if (!value) return ''
  if (value === '*') return '*'
  if (value.startsWith('*.')) return `*.${value.slice(2).replace(/\.+$/, '')}`
  if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1)

  return value
}

const isMatchingHost = (hostname: string, hostPattern: string) => {
  const normalizedPattern = normalizeHostPattern(hostPattern)
  const normalizedHostname = hostname.trim().toLowerCase().replace(/\.+$/, '')

  if (!normalizedPattern || !normalizedHostname) return false
  if (normalizedPattern === '*') return true
  if (normalizedPattern.startsWith('*.')) {
    const baseHost = normalizedPattern.slice(2)
    return Boolean(baseHost) && (normalizedHostname === baseHost || normalizedHostname.endsWith(`.${baseHost}`))
  }

  return normalizedHostname === normalizedPattern
}

const findMatchingRule = (url: NormalizedWebViewUrl, rules: readonly WebViewAccessRule[]) => {
  const hostname = url.hostname.toLowerCase()

  return rules.find((rule) => {
    const isHostMatched = rule.hosts.some(hostPattern => isMatchingHost(hostname, hostPattern))
    const isPathMatched = toPathRegExp(rule.pathPattern).test(url.pathname)

    return isHostMatched && isPathMatched
  })
}

interface ParsedAuthority {
  host: string
  hostname: string
  port: string
}

const parseAuthority = (authority: string): ParsedAuthority | null => {
  if (!authority || /[\\\s\u0000-\u001F\u007F@]/.test(authority)) return null

  let hostname = ''
  let port = ''

  if (authority.startsWith('[')) {
    const closingIndex = authority.indexOf(']')
    if (closingIndex <= 1) return null
    hostname = authority.slice(1, closingIndex).toLowerCase()
    if (!/^[0-9a-f:.]+$/.test(hostname)) return null
    const rest = authority.slice(closingIndex + 1)
    if (rest) {
      if (!/^:\d{1,5}$/.test(rest)) return null
      port = rest.slice(1)
    }
  } else {
    const colonIndex = authority.indexOf(':')
    if (colonIndex >= 0) {
      if (authority.indexOf(':', colonIndex + 1) >= 0) return null
      const portPart = authority.slice(colonIndex + 1)
      if (!/^\d{1,5}$/.test(portPart)) return null
      hostname = authority.slice(0, colonIndex).toLowerCase().replace(/\.+$/, '')
      port = portPart
    } else {
      hostname = authority.toLowerCase().replace(/\.+$/, '')
    }
    if (!hostname || hostname.length > 253 || !/^[a-z0-9\-._~%]+$/.test(hostname)) return null
  }

  const portNumber = port ? Number(port) : undefined
  if (portNumber !== undefined && (portNumber < 1 || portNumber > 65535)) return null

  const displayHostname = hostname.includes(':') ? `[${hostname}]` : hostname

  return {
    host: `${displayHostname}${port ? `:${port}` : ''}`,
    hostname,
    port,
  }
}

const getOrigin = (protocol: string, authority: ParsedAuthority) => {
  const isDefaultPort = (protocol === 'https:' && authority.port === '443')
    || (protocol === 'http:' && authority.port === '80')
  const portSuffix = authority.port && !isDefaultPort ? `:${authority.port}` : ''
  const displayHostname = authority.hostname.includes(':') ? `[${authority.hostname}]` : authority.hostname

  return `${protocol}//${displayHostname}${portSuffix}`
}

const createNormalizedUrl = (
  protocol: string,
  host: string,
  pathname = '/',
  search = '',
): NormalizedWebViewUrl | null => {
  const authority = parseAuthority(host)
  if (!authority) return null

  const normalizedPathname = pathname.startsWith('/') ? pathname : `/${pathname}`
  const normalizedSearch = search && search.startsWith('?') ? search : search ? `?${search}` : ''
  const origin = getOrigin(protocol, authority)
  const href = `${origin}${normalizedPathname}${normalizedSearch}`

  return {
    hostname: authority.hostname,
    href,
    origin,
    pathname: normalizedPathname,
    protocol,
    search: normalizedSearch,
    toString: () => href,
  }
}

const normalizeUrl = (input: string): NormalizedWebViewUrl | null => {
  const value = input.trim()

  if (!value || /[\\\u0000-\u001F\u007F]/.test(value)) return null

  const protocolMatch = value.match(protocolPattern)
  if (!protocolMatch) return null

  const protocol = protocolMatch[1].toLowerCase()
  const valueWithoutProtocol = value.slice(protocol.length)

  if (!valueWithoutProtocol.startsWith('//')) {
    return null
  }

  const valueWithoutSlashes = valueWithoutProtocol.slice(2)
  const firstPathIndex = [...'/?#']
    .map(char => valueWithoutSlashes.indexOf(char))
    .filter(index => index >= 0)
    .sort((left, right) => left - right)[0]

  const host = firstPathIndex === undefined
    ? valueWithoutSlashes
    : valueWithoutSlashes.slice(0, firstPathIndex)
  const pathAndQueryWithHash = firstPathIndex === undefined
    ? ''
    : valueWithoutSlashes.slice(firstPathIndex)
  const hashIndex = pathAndQueryWithHash.indexOf('#')
  const pathAndQuery = hashIndex >= 0 ? pathAndQueryWithHash.slice(0, hashIndex) : pathAndQueryWithHash
  const queryIndex = pathAndQuery.indexOf('?')

  if (queryIndex === 0) {
    return createNormalizedUrl(protocol, host, '/', pathAndQuery)
  }

  if (queryIndex > 0) {
    return createNormalizedUrl(protocol, host, pathAndQuery.slice(0, queryIndex), pathAndQuery.slice(queryIndex))
  }

  return createNormalizedUrl(protocol, host, pathAndQuery || '/')
}

const maskPhone = (phone?: string) => {
  if (!phone) return undefined
  return maskedPhonePattern.test(phone) ? phone.replace(maskedPhonePattern, '$1****$2') : phone
}

export const sanitizeWebViewUserInfo = (
  userInfo?: Record<string, unknown> | WebViewInitUserInfo | null,
): WebViewInitUserInfo | undefined => {
  if (!userInfo) return undefined

  const sanitized = {
    avatar: typeof userInfo.avatar === 'string' ? userInfo.avatar : undefined,
    name: typeof userInfo.name === 'string' ? userInfo.name : undefined,
    nickname: typeof userInfo.nickname === 'string' ? userInfo.nickname : undefined,
    orgName: typeof userInfo.orgName === 'string' ? userInfo.orgName : undefined,
    phone: maskPhone(typeof userInfo.phone === 'string' ? userInfo.phone : undefined),
    roleName: typeof userInfo.roleName === 'string' ? userInfo.roleName : undefined,
  }

  return Object.fromEntries(
    Object.entries(sanitized).filter(([, value]) => value !== undefined),
  ) as WebViewInitUserInfo
}

export const buildWebViewInitContext = (options: BuildWebViewInitContextOptions) => {
  const canReadToken = options.bridgeMethods.includes('getToken')
  const canReadUserInfo = options.bridgeMethods.includes('getUserInfo')

  return {
    env: {
      bridgeVersion: String(WEBVIEW_BRIDGE_VERSION),
      isLogin: options.isLogin,
      platform: options.platform,
      route: options.route,
    },
    token: canReadToken ? options.token : undefined,
    userInfo: canReadUserInfo ? sanitizeWebViewUserInfo(options.userInfo ?? undefined) : undefined,
  }
}

export const buildWebViewInitQueryValue = (options: BuildWebViewInitContextOptions) => {
  return JSON.stringify({
    bridgeMethods: options.bridgeMethods,
    bridgeSource: WEBVIEW_BRIDGE_SOURCE,
    bridgeVersion: WEBVIEW_BRIDGE_VERSION,
    env: buildWebViewInitContext(options).env,
  })
}

export const buildWebViewPageParams = (options: OpenWebViewOptions) => {
  const params: Record<string, string> = {
    url: encodeURIComponent(options.url),
  }

  if (options.title) {
    params.title = encodeURIComponent(options.title)
  }

  if (options.debug) {
    params.debug = '1'
  }

  return params
}

export const buildWebViewPageUrl = (options: OpenWebViewOptions) => {
  const params = Object.entries(buildWebViewPageParams(options))
    .map(([key, value]) => `${key}=${value}`)

  return `${WEBVIEW_PAGE_PATH}?${params.join('&')}`
}

export const buildWebViewPageRoute = (options: OpenWebViewOptions): WebViewRouteLocation => {
  return {
    name: 'webview',
    params: buildWebViewPageParams(options),
  }
}

export const openWebView = (options: OpenWebViewOptions) => {
  uni.navigateTo({
    url: buildWebViewPageUrl(options),
  })
}

const decodeRouteValueOnce = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const decodeRouteValue = (value: string) => {
  let decodedValue = value.trim()

  for (let index = 0; index < 3; index += 1) {
    const nextValue = decodeRouteValueOnce(decodedValue).trim()

    if (nextValue === decodedValue) break
    decodedValue = nextValue
  }

  return decodedValue
}

export const parseWebViewRouteQuery = (query?: Record<string, unknown> | null): ParseWebViewRouteQueryResult | null => {
  if (!query) return null

  const rawUrl = typeof query.url === 'string' ? decodeRouteValue(query.url) : ''
  const rawTitle = typeof query.title === 'string' ? decodeRouteValue(query.title) : ''

  if (!rawUrl) return null

  return {
    title: rawTitle || undefined,
    url: rawUrl,
  }
}

const getStringRouteValue = (...values: unknown[]) => {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0)
}

const getCurrentPageOptions = (): Record<string, unknown> => {
  const currentPage = getCurrentPages().at(-1) as { options?: Record<string, unknown>, $page?: { fullPath?: string } } | undefined

  if (currentPage?.options) return currentPage.options

  const fullPath = currentPage?.$page?.fullPath
  if (!fullPath) return {}

  return Object.fromEntries(
    fullPath
      .split('?')[1]
      ?.split('&')
      .filter(Boolean)
      .map((item) => {
        const [key, ...valueParts] = item.split('=')
        return [key, valueParts.join('=')]
      }) || [],
  )
}

export const parseWebViewRouteLocation = (route?: WebViewRouteLike | null): ParseWebViewRouteQueryResult | null => {
  const query = route?.query || {}
  const params = route?.params || {}
  const currentPageOptions = getCurrentPageOptions()

  return parseWebViewRouteQuery({
    title: getStringRouteValue(query.title, params.title, currentPageOptions.title),
    url: getStringRouteValue(query.url, params.url, currentPageOptions.url),
  })
}

const formatParsedUrlForError = (url: string) => {
  if (!url) return ''
  return url.length > 160 ? `${url.slice(0, 160)}...` : url
}

export const buildWebViewRuntimeUrl = (url: NormalizedWebViewUrl, initQueryValue: string) => {
  const separator = url.search ? '&' : '?'

  return `${url.toString()}${separator}${WEBVIEW_INIT_QUERY_KEY}=${encodeURIComponent(initQueryValue)}`
}

export const normalizeWebViewBridgePayload = (payload: unknown): NormalizePayloadResult => {
  if (typeof payload !== 'object' || payload === null) {
    return {
      error: {
        code: 'INVALID_PAYLOAD',
        message: 'Bridge payload must be an object.',
      },
      ok: false,
    }
  }

  const record = payload as Record<string, unknown>
  const id = typeof record.id === 'string' ? record.id.trim() : ''
  const method = typeof record.method === 'string' ? record.method : ''
  const source = typeof record.source === 'string' ? record.source : ''
  const version = typeof record.version === 'number' ? record.version : Number.NaN
  const params = typeof record.params === 'object' && record.params !== null ? record.params as Record<string, unknown> : {}

  if (!id || !isAllowedMethod(method) || source !== WEBVIEW_BRIDGE_SOURCE || version !== WEBVIEW_BRIDGE_VERSION) {
    return {
      error: {
        code: 'INVALID_PAYLOAD',
        message: 'Bridge payload is invalid.',
      },
      ok: false,
    }
  }

  return {
    ok: true,
    value: {
      id,
      method,
      params,
      source,
      version,
    },
  }
}

export const resolveWebViewAccess = (input: string, options: ResolveWebViewAccessOptions): ResolveWebViewAccessResult => {
  const url = normalizeUrl(input)

  if (!url) {
    return {
      allowed: false,
      code: 'INVALID_URL',
    }
  }

  if (!isAllowedProtocol(url.protocol, options.isDev)) {
    return {
      allowed: false,
      code: 'UNSUPPORTED_PROTOCOL',
      url,
    }
  }

  const rule = findMatchingRule(url, options.rules)

  if (!rule) {
    return {
      allowed: false,
      code: 'URL_NOT_ALLOWED',
      url,
    }
  }

  if (rule.requiresAuth && !options.isLoggedIn) {
    return {
      allowed: false,
      code: 'AUTH_REQUIRED',
      rule,
      url,
    }
  }

  return {
    allowed: true,
    rule,
    url,
  }
}

interface BridgeResponse {
  data?: Record<string, unknown>
  error?: {
    code: string
    message: string
  }
  id: string
  source: string
  success: boolean
  version: number
}

interface BridgeRuntimeError {
  code: string
  message: string
}

const iframeAllow = 'clipboard-read; clipboard-write; fullscreen; geolocation'
const iframeSandbox = 'allow-forms allow-modals allow-popups allow-scripts'

const createBridgeError = (code: string, message: string): BridgeRuntimeError => ({
  code,
  message,
})

const createBridgeResponse = (id: string, success: boolean, data?: Record<string, unknown>, error?: BridgeRuntimeError): BridgeResponse => ({
  data,
  error,
  id,
  source: WEBVIEW_BRIDGE_SOURCE,
  success,
  version: WEBVIEW_BRIDGE_VERSION,
})

const getRuntimePlatform = () => {
  try {
    return uni.getSystemInfoSync().uniPlatform || 'unknown'
  } catch {
    return 'unknown'
  }
}

const extractWebViewMessagePayload = (value: unknown) => {
  if (Array.isArray(value)) {
    return value.at(-1)
  }

  return value
}

export const useWebView = () => {
  const userStore = useUserStore()
  const route = useRoute()

  const pageTitle = shallowRef('网页容器')
  const pageUrl = shallowRef('')
  const pageReady = shallowRef(false)
  const pageLoaded = shallowRef(false)
  const errorTitle = shallowRef('')
  const errorMessage = shallowRef('')
  const activeRule = shallowRef<WebViewAccessRule | null>(null)
  const activeUrl = shallowRef<NormalizedWebViewUrl | null>(null)
  const redirectedToLogin = shallowRef(false)

  /**
   * 桥接调用日志：网页侧调 bridge 时原生侧的执行记录。
   * 桥接是黑盒，出问题时没有日志基本无法定位，示例页与调试面板都依赖它。
   */
  const bridgeLogs = shallowRef<BridgeLogEntry[]>([])

  const pushBridgeLog = (entry: Omit<BridgeLogEntry, 'id' | 'time'>) => {
    const log: BridgeLogEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      time: Date.now(),
    }

    bridgeLogs.value = [log, ...bridgeLogs.value].slice(0, BRIDGE_LOG_MAX)
  }

  const clearBridgeLogs = () => {
    bridgeLogs.value = []
  }

  const hasError = computed(() => Boolean(errorTitle.value))
  const isH5 = computed(() => getRuntimePlatform() === 'h5')
  const bridgeEnv = computed(() => {
    const bridgeMethods = activeRule.value?.bridgeMethods || []

    return {
      bridgeSource: WEBVIEW_BRIDGE_SOURCE,
      bridgeVersion: String(WEBVIEW_BRIDGE_VERSION),
      isLogin: userStore.isLogin,
      platform: getRuntimePlatform(),
      responseMode: isH5.value ? 'window-post-message' : 'post-message-only',
      route: WEBVIEW_PAGE_PATH,
      supportedMethods: bridgeMethods,
    }
  })

  const setPageError = (title: string, message: string) => {
    pageReady.value = false
    pageLoaded.value = false
    errorTitle.value = title
    errorMessage.value = message
  }

  const clearPageError = () => {
    errorTitle.value = ''
    errorMessage.value = ''
  }

  const buildProtectedRedirect = () => {
    const currentQuery = parseWebViewRouteLocation(route as WebViewRouteLike)

    if (!currentQuery) return ''

    return buildWebViewPageUrl(currentQuery)
  }

  const applyAccess = () => {
    const parsedQuery = parseWebViewRouteLocation(route as WebViewRouteLike)

    if (!parsedQuery) {
      setPageError('链接参数缺失', '请通过统一的 WebView 打开方法进入该页面。')
      return
    }

    const resolved = resolveWebViewAccess(parsedQuery.url, {
      isDev: IS_DEV,
      isLoggedIn: userStore.isLogin,
      rules: DEFAULT_WEBVIEW_ACCESS_RULES,
    })

    if (!resolved.allowed) {
      if (resolved.code === 'AUTH_REQUIRED') {
        const redirect = buildProtectedRedirect()

        if (!redirect || redirectedToLogin.value) {
          setPageError('需要登录', '当前页面要求登录后访问，请先完成登录。')
          return
        }

        redirectedToLogin.value = true
        uni.redirectTo({
          url: `/pages/main/login/index?redirect=${encodeURIComponent(redirect)}`,
        })
        return
      }

      const errorMap: Record<string, { message: string, title: string }> = {
        INVALID_URL: {
          message: `目标链接格式不正确，无法打开。当前解析到：${formatParsedUrlForError(parsedQuery.url)}`,
          title: '链接无效',
        },
        UNSUPPORTED_PROTOCOL: {
          message: '仅支持 https 链接；开发环境下可放行本地 http 地址。',
          title: '协议不受支持',
        },
        URL_NOT_ALLOWED: {
          message: '当前链接未命中白名单规则，请先在配置中登记可访问域名和路径。',
          title: '链接不可访问',
        },
      }

      const nextError = errorMap[resolved.code || 'INVALID_URL']

      setPageError(nextError.title, nextError.message)
      return
    }

    redirectedToLogin.value = false
    clearPageError()

    const matchedRule = resolved.rule || null
    const resolvedUrl = resolved.url || null
    const nextTitle = parsedQuery.title?.trim() || matchedRule?.title?.trim() || resolvedUrl?.hostname || '网页容器'
    const initQueryValue = buildWebViewInitQueryValue({
      bridgeMethods: matchedRule?.bridgeMethods || [],
      isLogin: userStore.isLogin,
      platform: getRuntimePlatform(),
      route: WEBVIEW_PAGE_PATH,
    })

    activeRule.value = matchedRule
    activeUrl.value = resolvedUrl
    pageTitle.value = nextTitle
    pageUrl.value = resolvedUrl ? buildWebViewRuntimeUrl(resolvedUrl, initQueryValue) : ''
    pageReady.value = true
    pageLoaded.value = false
  }

  const buildBridgeContext = () => {
    return buildWebViewInitContext({
      bridgeMethods: activeRule.value?.bridgeMethods || [],
      isLogin: userStore.isLogin,
      platform: getRuntimePlatform(),
      route: WEBVIEW_PAGE_PATH,
      token: userStore.token,
      userInfo: userStore.userInfo as WebViewInitUserInfo | null,
    })
  }

  const ensureMethodAllowed = (method: WebViewBridgeMethod) => {
    const bridgeMethods = activeRule.value?.bridgeMethods || []

    if (!bridgeMethods.includes(method)) {
      throw createBridgeError('METHOD_NOT_ALLOWED', `当前链接未开放 ${method} 能力。`)
    }
  }

  const close = () => {
    uni.navigateBack({
      fail: switchToHomeTab,
    })
  }

  const navigate = (params: Record<string, unknown>) => {
    const rawUrl = typeof params.url === 'string' ? params.url.trim() : ''
    const nextTitle = typeof params.title === 'string' ? params.title.trim() : undefined

    if (!rawUrl) {
      throw createBridgeError('INVALID_PARAMS', 'navigate 缺少有效的 url 参数。')
    }

    // 所有页面都收敛在 src/pages/ 下，主包以 /pages/main/ 开头，分包为 /pages/business/xxx
    if (rawUrl.startsWith('/pages/')) {
      if (isTabbarPath(rawUrl)) {
        // 网页侧可能传入已失效的旧路径，切换失败时兜底回首页
        uni.switchTab({
          url: rawUrl as '/pages/main/index/index' | '/pages/main/my/index',
          fail: switchToHomeTab,
        })
      } else {
        uni.navigateTo({ url: rawUrl })
      }

      return {
        internal: true,
        url: rawUrl,
      }
    }

    const resolved = resolveWebViewAccess(rawUrl, {
      isDev: IS_DEV,
      isLoggedIn: userStore.isLogin,
      rules: DEFAULT_WEBVIEW_ACCESS_RULES,
    })

    if (!resolved.allowed || !resolved.url) {
      throw createBridgeError('NAVIGATION_BLOCKED', '目标链接未通过白名单校验。')
    }

    uni.navigateTo({
      url: buildWebViewPageUrl({
        title: nextTitle,
        url: resolved.url.toString(),
      }),
    })

    return {
      internal: false,
      url: resolved.url.toString(),
    }
  }

  const share = () => {
    uni.showToast({
      icon: 'none',
      title: '请使用系统或右上角分享能力',
    })

    return {
      supported: false,
    }
  }

  const executeBridgeMethod = async (payload: WebViewBridgePayload) => {
    ensureMethodAllowed(payload.method)

    switch (payload.method) {
      case 'setTitle': {
        const nextTitle = typeof payload.params.title === 'string' ? payload.params.title.trim() : ''

        if (!nextTitle) {
          throw createBridgeError('INVALID_PARAMS', 'setTitle 缺少有效的 title 参数。')
        }

        pageTitle.value = nextTitle

        return {
          title: nextTitle,
        }
      }

      case 'close':
        close()
        return {
          closed: true,
        }

      case 'navigate':
        return navigate(payload.params)

      case 'share':
        return share()

      case 'getToken':
        if (!userStore.isLogin || !userStore.token) {
          throw createBridgeError('UNAUTHORIZED', '当前未登录，无法提供 token。')
        }

        return {
          token: userStore.token,
        }

      case 'getUserInfo': {
        if (!userStore.isLogin || !userStore.userInfo) {
          throw createBridgeError('UNAUTHORIZED', '当前未登录，无法提供用户信息。')
        }

        return {
          userInfo: buildBridgeContext().userInfo,
        }
      }

      case 'getEnv':
        return {
          env: bridgeEnv.value,
        }

      default:
        throw createBridgeError('METHOD_NOT_ALLOWED', '当前方法未实现。')
    }
  }

  const dispatchBridgePayload = async (
    payload: unknown,
    respond?: (response: BridgeResponse) => void,
  ) => {
    const normalized = normalizeWebViewBridgePayload(payload)

    if (!normalized.ok || !normalized.value) {
      if (respond) {
        respond(createBridgeResponse('invalid', false, undefined, normalized.error || createBridgeError('INVALID_PAYLOAD', 'Bridge payload is invalid.')))
      }
      return
    }

    try {
      const data = await executeBridgeMethod(normalized.value)

      pushBridgeLog({
        method: normalized.value.method,
        params: normalized.value.params,
        status: 'success',
      })

      if (respond) {
        respond(createBridgeResponse(normalized.value.id, true, data))
      }
    } catch (error) {
      const bridgeError = typeof error === 'object' && error && 'code' in error && 'message' in error
        ? error as BridgeRuntimeError
        : createBridgeError('EXECUTION_FAILED', error instanceof Error ? error.message : '桥接调用失败。')

      pushBridgeLog({
        method: normalized.value.method,
        params: normalized.value.params,
        status: 'error',
        errorCode: bridgeError.code,
        errorMessage: bridgeError.message,
      })

      if (respond) {
        respond(createBridgeResponse(normalized.value.id, false, undefined, bridgeError))
      }
    }
  }

  const handleH5Message = async (event: MessageEvent) => {
    if (!activeUrl.value || typeof document === 'undefined') return

    const frames = document.querySelectorAll('iframe')
    const frameWindow = frames.length === 1 ? frames[0].contentWindow : null
    if (!frameWindow || event.source !== frameWindow) return

    const isOpaqueOrigin = event.origin === 'null'
    if (!isOpaqueOrigin && event.origin !== activeUrl.value.origin) return

    await dispatchBridgePayload(event.data, (response) => {
      const targetWindow = event.source as WindowProxy | null

      targetWindow?.postMessage(response, isOpaqueOrigin ? '*' : event.origin)
    })
  }

  const handleWebViewMessage = async (event: { detail?: { data?: unknown } }) => {
    const payload = extractWebViewMessagePayload(event.detail?.data)

    await dispatchBridgePayload(payload)
  }

  const handleFrameLoad = () => {
    pageLoaded.value = true
  }

  const handleFrameError = (event?: { detail?: { errMsg?: string } }) => {
    const errMsg = event?.detail?.errMsg
    const message = getRuntimePlatform() === 'mp-weixin'
      ? '目标网页无法被微信小程序 web-view 打开。请确认该域名已在小程序后台配置为业务域名，或开发工具已开启“不校验合法域名、web-view（业务域名）”。'
      : '目标网页暂时无法访问，请稍后重试。'

    setPageError('页面加载失败', errMsg ? `${message}（${errMsg}）` : message)
  }

  const retry = () => {
    applyAccess()
  }

  watch(
    [
      () => route.query?.url,
      () => route.query?.title,
      () => (route as WebViewRouteLike).params?.url,
      () => (route as WebViewRouteLike).params?.title,
      () => userStore.isLogin,
    ],
    applyAccess,
    {
      immediate: true,
    },
  )

  onMounted(() => {
    if (!isH5.value) return
    window.addEventListener('message', handleH5Message)
  })

  onBeforeUnmount(() => {
    if (!isH5.value) return
    window.removeEventListener('message', handleH5Message)
  })

  return {
    bridgeEnv,
    bridgeLogs,
    clearBridgeLogs,
    errorMessage,
    errorTitle,
    handleFrameError,
    handleFrameLoad,
    handleWebViewMessage,
    hasError,
    iframeAllow,
    iframeSandbox,
    isH5,
    pageLoaded,
    pageReady,
    pageTitle,
    pageUrl,
    retry,
  }
}
