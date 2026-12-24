import apiClient from '@/api/axios'
import { API_ENDPOINTS } from '@/constants/api-endpoints'
import type { ApiOkResponse } from '@/shared/interfaces/api-response.interface'
import type { Ticket, TicketPriority, TicketStatus } from '@/lib/types'

export type TicketFilters = {
  status?: string
  priority?: string
  category_id?: string
  executor_id?: string
  limit?: number
  offset?: number
}

export type UpdateTicketParams = {
  name?: string
  text?: string
  category_id?: number
  tag_ids?: number[]
}

const unwrap = <T>(response: { data: ApiOkResponse<T> }) => response.data.data

export const getTickets = async (filters: TicketFilters = {}) => {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value && value !== 'all'),
  )
  const response = await apiClient.get<ApiOkResponse<Ticket[]>>(
    API_ENDPOINTS.TICKETS.list(),
    { params },
  )
  return response.data.data
}

export const getTicket = async (id: number) => {
  const response = await apiClient.get<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.byId(id),
  )
  return unwrap(response)
}

export const createTicket = async (form: FormData) => {
  const response = await apiClient.post<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.list(),
    form,
  )
  return unwrap(response)
}

export const updateTicket = async (id: number, params: UpdateTicketParams) => {
  const response = await apiClient.patch<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.byId(id),
    params,
  )
  return unwrap(response)
}

export const updateTicketStatus = async (id: number, status: TicketStatus) => {
  const response = await apiClient.patch<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.status(id),
    { status },
  )
  return unwrap(response)
}

export const updateTicketPriority = async (
  id: number,
  priority: TicketPriority,
) => {
  const response = await apiClient.patch<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.priority(id),
    { priority },
  )
  return unwrap(response)
}

export const takeTicket = async (id: number) => {
  const response = await apiClient.post<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.take(id),
  )
  return unwrap(response)
}

export const assignTicket = async (id: number, executorId: number) => {
  const response = await apiClient.post<ApiOkResponse<Ticket>>(
    API_ENDPOINTS.TICKETS.assign(id),
    { executor_id: executorId },
  )
  return unwrap(response)
}

export const deleteAttachment = async (id: number) => {
  await apiClient.delete(API_ENDPOINTS.TICKETS.attachment(id))
}

export const downloadAttachment = async (id: number, filename: string) => {
  const response = await apiClient.get<Blob>(
    API_ENDPOINTS.TICKETS.attachment(id),
    {
      responseType: 'blob',
    },
  )
  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
