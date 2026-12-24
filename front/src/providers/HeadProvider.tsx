'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { configureMobx } from '@/config/mobx'
import { RootStore, RootStoreProvider } from '@/stores/global/root'

import ReactQueryProvider from './ReactQueryProvider'

configureMobx()

export default function HeadProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new RootStore())

  useEffect(() => {
    void store.auth.hydrate()
  }, [store])

  return (
    <ReactQueryProvider store={store}>
      <RootStoreProvider store={store}>{children}</RootStoreProvider>
    </ReactQueryProvider>
  )
}
