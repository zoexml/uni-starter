// 通用响应格式
export interface IResponse<T = any> {
  code: number | string
  data: T
  message: string
  status: string | number
}

// 分页响应数据
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
