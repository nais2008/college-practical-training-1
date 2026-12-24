export type AccountRole = 'applicant' | 'executor' | 'admin'

export type AccountApi = {
  id: number
  email: string
  role: AccountRole
  avatar: string | null
}

export type Account = AccountApi

export const normalizeAccount = (account: AccountApi): Account => ({
  id: account.id,
  email: account.email,
  role: account.role,
  avatar: account.avatar ?? null,
})
