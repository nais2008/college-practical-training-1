import { QueryClient } from '@tanstack/react-query'

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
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
}
