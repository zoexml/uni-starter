/**
 * 协议详情页路由构造。
 */
import type { AgreementType } from '@/types/content'

const AGREEMENT_TITLES: Record<AgreementType, string> = {
  user: '用户协议',
  privacy: '隐私政策',
}

export const buildAgreementDetailRoute = (type: AgreementType) => ({
  name: 'agreement-detail',
  query: { type, title: AGREEMENT_TITLES[type] },
})
