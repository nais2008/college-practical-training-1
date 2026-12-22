'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode } from 'react'

import type { RootStore } from '@/stores/global/root/RootStore'

export default function ReactQueryProvider({
  store,
  children,
}: {
  store: RootStore
  children: ReactNode
}) {
  return (
    <QueryClientProvider client={store.queryClient}>
      {children}
    </QueryClientProvider>
  )
}
