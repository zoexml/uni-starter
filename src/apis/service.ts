import type { ChatMessage, ChatSession } from '@/types/service'
import { http } from '@/utils/http'

/** 会话列表 */
export function fetchChatSessionsApi() {
  return http.Get<ChatSession[]>('/service/sessions')
}

/** 会话欢迎语 */
export function fetchChatWelcomeApi() {
  return http.Get<ChatMessage[]>('/service/welcome')
}

/** 发送消息，返回客服自动回复内容 */
export function sendChatMessageApi(content: string) {
  return http.Post<string>('/service/send', { content }, {
    meta: { toast: false },
  })
}
