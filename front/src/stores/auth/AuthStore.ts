import { makeAutoObservable, runInAction } from 'mobx'

import { queryKeys } from '@/config/query'
import {
  getCurrentAccount,
  loginAccount,
  logoutAccount,
  registerAccount,
  type RegisterAccountParams,
} from '@/services/auth.service'
import MobxQuery from '@/stores/global/mobxQuery/MobxQuery'
import type { Account } from '@/shared/interfaces/account.interface'
import type { RootStore } from '@/stores/global/root/RootStore'

export class AuthStore {
  account: Account | null = null
  ready = false
  busy = false

  readonly currentAccountQuery: MobxQuery<
    Account,
    Error,
    Account,
    Account,
    typeof queryKeys.auth.me
  >

  constructor(private readonly rootStore: RootStore) {
    this.currentAccountQuery = new MobxQuery(
      () => ({
        queryKey: queryKeys.auth.me,
        queryFn: getCurrentAccount,
        retry: false,
      }),
      rootStore.queryClient,
    )
    makeAutoObservable(this)
  }

  get user() {
    return this.account
  }

  async hydrate() {
    if (this.ready) return

    try {
      const account = await this.rootStore.queryClient.fetchQuery({
        queryKey: queryKeys.auth.me,
        queryFn: getCurrentAccount,
        retry: false,
      })
      runInAction(() => {
        this.account = account
      })
    } catch {
      runInAction(() => {
        this.account = null
      })
    } finally {
      runInAction(() => {
        this.ready = true
      })
    }
  }

  async login(email: string, password: string) {
    this.busy = true
    try {
      const account = await loginAccount(email, password)
      runInAction(() => {
        this.account = account
        this.ready = true
      })
      await this.rootStore.queryClient.invalidateQueries({
        queryKey: queryKeys.auth.me,
      })
      return account
    } finally {
      runInAction(() => {
        this.busy = false
      })
    }
  }

  async register(params: RegisterAccountParams) {
    this.busy = true
    try {
      return await registerAccount(params)
    } finally {
      runInAction(() => {
        this.busy = false
      })
    }
  }

  async logout() {
    this.busy = true
    try {
      await logoutAccount()
      runInAction(() => {
        this.account = null
        this.ready = true
      })
      this.rootStore.queryClient.removeQueries({ queryKey: queryKeys.auth.me })
    } finally {
      runInAction(() => {
        this.busy = false
      })
    }
  }
}
