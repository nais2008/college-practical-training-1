'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { RootStore } from './RootStore'

const RootStoreContext = createContext<RootStore | null>(null)

export function RootStoreProvider({
  store,
  children,
}: {
  store: RootStore
  children: ReactNode
}) {
  return (
    <RootStoreContext.Provider value={store}>
      {children}
    </RootStoreContext.Provider>
  )
}

export function useRootStore() {
  const store = useContext(RootStoreContext)
  if (!store) {
    throw new Error('useRootStore must be used inside RootStoreProvider')
  }
  return store
}
