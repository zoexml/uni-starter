/**
 * 本地 mock 分发器：SERVER_BASEURL 为空时由它接管请求，
 * 页面仍通过 apis/http 以真实请求的形态调用。
 */
import type { AgreementType, ArticleQuery } from '@/types/content'
import type { IResponse } from '@/types/index'
import type { UploadSignatureParams } from '@/types/upload'
import type { PhoneAuthPayload } from '@/types/user'
import { ResultEnum } from '@/common/enum'
import { SERVER_BASEURL } from '@/common/config'
import { fetchAgreementContent, fetchArticlePage } from '@/mocks/content'
import { mockLoginByPhone, mockLoginByPhoneAuth, mockLogout, mockSendVerifyCode } from '@/mocks/auth'
import { CHAT_SESSIONS, CHAT_WELCOME, mockSendMessage } from '@/mocks/service'
import { mockFetchUploadSignature } from '@/mocks/upload'

type MockHandler = (data?: Record<string, any>) => any | Promise<any>

const toPositiveInt = (value: unknown, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}
const toNonNegativeInt = (value: unknown, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback
}
const toBusinessError = (error: unknown) => ({
  code: ResultEnum.Error,
  message: error instanceof Error ? error.message : '操作失败',
})

const handlers: Record<string, MockHandler> = {
  'GET /article/page': (data = {}) => {
    const keyword = data.keyword
    const query: ArticleQuery = {
      page: toPositiveInt(data.page, 1),
      pageSize: toPositiveInt(data.pageSize, 10),
      keyword: typeof keyword === 'string' ? keyword : '',
    }
    return fetchArticlePage(query)
  },
  'GET /example/loading': async (data = {}) => {
    const ms = toNonNegativeInt(data.ms, 0)
    if (ms > 0) await new Promise(resolve => setTimeout(resolve, ms))
    return { ms, finishedAt: Date.now() }
  },
  'POST /auth/send-code': async (data = {}) => {
    try {
      return await mockSendVerifyCode(String(data.phone ?? ''))
    } catch (error) {
      return toBusinessError(error)
    }
  },
  'POST /auth/login': async (data = {}) => {
    try {
      return await mockLoginByPhone(String(data.phone ?? ''), String(data.verifyCode ?? ''))
    } catch (error) {
      return toBusinessError(error)
    }
  },
  'POST /auth/login/phone': async (data = {}) => {
    try {
      return await mockLoginByPhoneAuth(data as PhoneAuthPayload)
    } catch (error) {
      return toBusinessError(error)
    }
  },
  'POST /auth/logout': async () => {
    await mockLogout()
    return true
  },
  'POST /auth/refresh': () => {
    const stamp = Date.now()
    return {
      token: `mock_refresh_token_${stamp}`,
      refreshToken: `mock_refresh_refresh_${stamp}`,
    }
  },
  'GET /agreement/detail': (data = {}) => {
    const type = data.type === 'privacy' ? 'privacy' : 'user'
    return fetchAgreementContent(type as AgreementType)
  },
  'GET /service/sessions': () => CHAT_SESSIONS,
  'GET /service/welcome': () => CHAT_WELCOME,
  'POST /service/send': (data = {}) => mockSendMessage(String(data.content ?? '')),
  'POST /upload/signature': async (data = {}) => {
    try {
      return await mockFetchUploadSignature(data as unknown as UploadSignatureParams)
    } catch (error) {
      return toBusinessError(error)
    }
  },
}

function isBusinessEnvelope(body: any): body is IResponse<unknown> {
  return !!body && typeof body === 'object' && 'code' in body
}

export async function dispatchMock(method: string, url: string, data?: Record<string, any>): Promise<IResponse<unknown>> {
  const path = url.split('?')[0]
  const handler = handlers[`${method.toUpperCase()} ${path}`]
  if (!handler) {
    return { code: ResultEnum.NotFound, message: '接口不存在', data: null }
  }
  const body = await handler(data)
  if (isBusinessEnvelope(body)) return body
  return { code: ResultEnum.Success, message: 'ok', data: body }
}

export function isMockMode() {
  return !SERVER_BASEURL
}
