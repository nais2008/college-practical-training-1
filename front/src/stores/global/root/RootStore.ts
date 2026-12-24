import { QueryClient } from '@tanstack/react-query'

import { AuthStore } from '@/stores/auth/AuthStore'
import { createQueryClient } from '@/config/query'

export class RootStore {
  readonly queryClient: QueryClient
  readonly auth: AuthStore

  constructor(queryClient = createQueryClient()) {
    this.queryClient = queryClient
    this.auth = new AuthStore(this)
  }
}
