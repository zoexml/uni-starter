declare const process: { env?: { NODE_ENV?: string } }
/** 后端服务地址。留空时由本地 mock 接管请求。 */
export const SERVER_BASEURL = ''
/** 认证模式：single 单 token；double 双 token 自动刷新 */
export const AUTH_MODE: 'single' | 'double' = 'single'
export const REQUEST_TIMEOUT = 5000

export const IS_DEV = process.env?.NODE_ENV !== 'production'
export const ENABLE_EXAMPLE = process.env?.NODE_ENV !== 'production'
export const __RUNTIME_ENV__ = {
  DEV: IS_DEV,
  PROD: !IS_DEV,
  MODE: IS_DEV ? 'development' : 'production',
}
export const __IMPORT_META_ENV__ = __RUNTIME_ENV__

export const APP_VERSION = '1.0.0'
