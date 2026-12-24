import apiClient from '@/api/axios'
import { API_ENDPOINTS } from '@/constants/api-endpoints'
import type { AuditListResponse } from '@/lib/types'

export type AuditFilters = {
  user_id?: number
  action?: string
  entity_type?: string
  entity_id?: number
  limit?: number
  offset?: number
}

export const getAuditLogs = async (filters: AuditFilters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '' && value !== 'all',
    ),
  )

  const response = await apiClient.get<AuditListResponse>(
    API_ENDPOINTS.AUDIT.list(),
    { params },
  )

  return {
    items: response.data.data,
    meta: response.data.meta,
  }
}
