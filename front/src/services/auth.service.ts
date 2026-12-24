import axios from 'axios'

import apiClient from '@/api/axios'
import { API_ENDPOINTS } from '@/constants/api-endpoints'
import {
  type AccountApi,
  type AccountRole,
  normalizeAccount,
} from '@/shared/interfaces/account.interface'
import type { ApiOkResponse } from '@/shared/interfaces/api-response.interface'

type AuthResponse = ApiOkResponse<AccountApi>

export type RegisterAccountParams = {
  email: string
  password: string
  role: Exclude<AccountRole, 'admin'>
}

type AuthErrorResponse = { message?: string }

export const getAuthErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<AuthErrorResponse>(error)) {
    return error.response?.data?.message || fallback
  }

  return fallback
}

export const getCurrentAccount = async () => {
  const response = await apiClient.get<AuthResponse>(API_ENDPOINTS.AUTH.me())
  return normalizeAccount(response.data.data)
}

export const loginAccount = async (email: string, password: string) => {
  const response = await apiClient.post<AuthResponse>(
    API_ENDPOINTS.AUTH.login(),
    { email, password },
  )
  return normalizeAccount(response.data.data)
}

export const registerAccount = async (params: RegisterAccountParams) => {
  const response = await apiClient.post<AuthResponse>(
    API_ENDPOINTS.AUTH.register(),
    params,
  )
  return normalizeAccount(response.data.data)
}

export const logoutAccount = async () => {
  await apiClient.post(API_ENDPOINTS.AUTH.logout())
}
