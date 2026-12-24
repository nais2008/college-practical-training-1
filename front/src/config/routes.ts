export const QUERY_PARAMS = {
  STATUS: 'status',
  PRIORITY: 'priority',
  CATEGORY: 'category_id',
  ROLE: 'role',
} as const

const withSearch = (path: string, search: URLSearchParams) => {
  const query = search.toString()
  return query ? `${path}?${query}` : path
}

export const ROUTES = {
  HOME: { path: '/', create: () => '/' },
  LOGIN: { path: '/login', create: () => '/login' },
  REGISTER: { path: '/register', create: () => '/register' },
  TICKETS: {
    path: '/tickets',
    create: (filters?: {
      status?: string
      priority?: string
      categoryId?: number | string
    }) => {
      const search = new URLSearchParams()

      if (filters?.status && filters.status !== 'all') {
        search.set(QUERY_PARAMS.STATUS, filters.status)
      }
      if (filters?.priority && filters.priority !== 'all') {
        search.set(QUERY_PARAMS.PRIORITY, filters.priority)
      }
      if (filters?.categoryId && filters.categoryId !== 'all') {
        search.set(QUERY_PARAMS.CATEGORY, String(filters.categoryId))
      }

      return withSearch('/tickets', search)
    },
  },
  NEW_TICKET: { path: '/tickets/new', create: () => '/tickets/new' },
  TICKET: {
    path: '/tickets/:id',
    create: (id: number | string) => `/tickets/${id}`,
  },
  ADMIN: { path: '/admin', create: () => '/admin' },
} as const
