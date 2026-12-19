import { computed, ref } from 'vue'

export interface UsePaginationOptions<T, P extends any[]> {
  initialPage?: number
  initialPageSize?: number
  data: (response: T) => any[]
  total: (response: T) => number
}

/**
 * 轻量分页：替代 alova 的 usePagination，保持 data/loading/page/pageCount/isLastPage/send/reload 接口。
 */
export function usePagination<T, P extends any[]>(fetcher: (page: number, pageSize: number, ...args: P) => Promise<T>, options: UsePaginationOptions<T, P>) {
  const page = ref(options.initialPage ?? 1)
  const pageSize = ref(options.initialPageSize ?? 10)
  const data = ref<any[]>([])
  const total = ref(0)
  const loading = ref(false)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize.value)))
  const isLastPage = computed(() => page.value >= pageCount.value)

  async function send(nextPage: number, ...args: P) {
    loading.value = true
    try {
      const response = await fetcher(nextPage, pageSize.value, ...args)
      const rows = options.data(response)
      data.value = nextPage === 1 ? rows : [...data.value, ...rows]
      total.value = options.total(response)
      page.value = nextPage
      return response
    } finally {
      loading.value = false
    }
  }

  async function reload(...args: P) {
    return send(options.initialPage ?? 1, ...args)
  }

  return { data, loading, page, pageCount, isLastPage, send, reload }
}
