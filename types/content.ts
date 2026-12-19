/** 首页/收藏/搜索通用资讯卡片项 */
export interface InformationCardItem {
  id?: string | number
  image?: string
  time?: string
  title: string
}

/** 资讯列表项，收藏页与搜索页共用 */
export interface ArticleItem {
  id: string
  title: string
  time: string
  image?: string
  category: string
}

/** 资讯分页查询参数 */
export interface ArticleQuery {
  page: number
  pageSize: number
  /** 关键词，空字符串表示不过滤 */
  keyword?: string
}

export type AgreementType = 'user' | 'privacy'

export interface AgreementMeta {
  type: AgreementType
  title: string
}
