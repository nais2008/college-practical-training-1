export const API_ENDPOINTS = {
  AUTH: {
    me: () => '/auth/me',
    login: () => '/auth/login',
    register: () => '/auth/register',
    logout: () => '/auth/logout',
  },
  USERS: {
    list: () => '/users',
    role: (id: number) => `/users/${id}/role`,
  },
  AUDIT: {
    list: () => '/audit',
  },
  CATEGORIES: {
    list: () => '/categories',
    byId: (id: number) => `/categories/${id}`,
  },
  TAGS: {
    list: () => '/tags',
    byId: (id: number) => `/tags/${id}`,
  },
  TICKETS: {
    list: () => '/tickets',
    byId: (id: number) => `/tickets/${id}`,
    status: (id: number) => `/tickets/${id}/status`,
    priority: (id: number) => `/tickets/${id}/priority`,
    take: (id: number) => `/tickets/${id}/take`,
    assign: (id: number) => `/tickets/${id}/assign`,
    attachments: (id: number) => `/tickets/${id}/attachments`,
    attachment: (id: number) => `/tickets/attachments/${id}`,
  },
} as const
