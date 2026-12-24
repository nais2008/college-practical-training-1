import { QueryCache, QueryClient } from '@tanstack/react-query'

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: 3,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
    queryCache: new QueryCache({
      onError: (error) => console.error(error),
    }),
  })

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  users: (role?: string) => ['users', role ?? 'all'] as const,
  categories: ['categories'] as const,
  tags: ['tags'] as const,
  tickets: (filters?: Record<string, unknown>) =>
    ['tickets', filters ?? {}] as const,
  ticket: (id: number) => ['ticket', id] as const,
  audit: (filters?: Record<string, unknown>) =>
    ['audit', filters ?? {}] as const,
}
