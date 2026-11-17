/** 客服会话 */
export type ChatMessageRole = 'user' | 'service'

export interface ChatMessage {
  id: string
  role: ChatMessageRole
  content: string
  time: string
  /** 发送中 / 已发送 / 失败，失败时消息旁可展示重试 */
  status?: 'sending' | 'sent' | 'failed'
}

export interface ChatSession {
  id: string
  title: string
  lastMessage: string
  time: string
  unread: number
}
