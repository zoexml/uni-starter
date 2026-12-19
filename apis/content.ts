import type { AgreementType, ArticleItem, ArticleQuery } from '@/types/content'
import type { PageResult } from '@/types/index'
import { http } from '@/utils/http'

/** 分页拉取资讯：收藏页与搜索页共用 */
export function fetchArticlePageApi(query: ArticleQuery) {
  return http.Get<PageResult<ArticleItem>>('/article/page', {
    params: query,
  })
}

/** 协议详情富文本 */
export function fetchAgreementApi(type: AgreementType) {
  return http.Get<string>('/agreement/detail', {
    params: { type },
  })
}
