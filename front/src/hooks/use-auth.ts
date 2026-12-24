'use client'

import { useRootStore } from '@/stores/global/root'

export const useAuth = () => useRootStore().auth

export const useCurrentAccount = () => {
  const auth = useAuth()
  return auth.account
}
