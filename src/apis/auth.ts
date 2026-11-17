import type { MockAuthSession, MockVerifyCodeResult, PhoneAuthPayload, RefreshTokenResult } from '@/types/user'
import { http } from '@/utils/http'

export function refreshTokenApi(refreshToken: string) {
  const method = http.Post<RefreshTokenResult>('/auth/refresh', {
    refreshToken,
  }, {
    meta: { authRole: 'refresh' },
  })
  return method
}

/** 发送短信验证码；mock 模式会直接把验证码放在返回体里，供模板自动填充 */
export function sendVerifyCodeApi(phone: string) {
  return http.Post<MockVerifyCodeResult>('/auth/send-code', {
    phone,
  }, {
    meta: { authRole: 'login', toast: false },
  })
}

export function loginApi(phone: string, verifyCode: string) {
  return http.Post<MockAuthSession>('/auth/login', {
    phone,
    verifyCode,
  }, {
    meta: { authRole: 'login', toast: false },
  })
}

/**
 * 微信一键手机号授权登录。
 * payload 为 AuthPhone 组件回调出来的凭证，透传给服务端换取 session。
 */
export function loginByPhoneAuthApi(payload: PhoneAuthPayload) {
  return http.Post<MockAuthSession>('/auth/login/phone', payload, {
    meta: { authRole: 'login', toast: false },
  })
}

export function logoutApi() {
  return http.Post<boolean>('/auth/logout')
}
