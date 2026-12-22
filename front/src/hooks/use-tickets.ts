'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/config/query'
import {
  assignTicket,
  createTicket,
  deleteAttachment,
  downloadAttachment,
  getTicket,
  getTickets,
  takeTicket,
  updateTicket,
  updateTicketPriority,
  updateTicketStatus,
  type TicketFilters,
  type UpdateTicketParams,
} from '@/services/ticket.service'
import type { TicketPriority, TicketStatus } from '@/lib/types'

export const useTickets = (filters: TicketFilters) =>
  useQuery({
    queryKey: queryKeys.tickets(filters),
    queryFn: () => getTickets(filters),
  })

export const useTicket = (id: number) =>
  useQuery({
    queryKey: queryKeys.ticket(id),
    queryFn: () => getTicket(id),
  })

export const useCreateTicketMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (form: FormData) => createTicket(form),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })
}

export const useUpdateTicketMutation = (id: number) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: UpdateTicketParams) => updateTicket(id, params),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id) })
      void queryClient.invalidateQueries({ queryKey: ['tickets'] })
    },
  })
}

export const useTicketActions = (id: number) => {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id) })
    void queryClient.invalidateQueries({ queryKey: ['tickets'] })
  }

  return {
    status: useMutation({
      mutationFn: (status: TicketStatus) => updateTicketStatus(id, status),
      onSuccess: invalidate,
    }),
    priority: useMutation({
      mutationFn: (priority: TicketPriority) =>
        updateTicketPriority(id, priority),
      onSuccess: invalidate,
    }),
    take: useMutation({
      mutationFn: () => takeTicket(id),
      onSuccess: invalidate,
    }),
    assign: useMutation({
      mutationFn: (executorId: number) => assignTicket(id, executorId),
      onSuccess: invalidate,
    }),
    deleteAttachment: useMutation({
      mutationFn: (attachmentId: number) => deleteAttachment(attachmentId),
      onSuccess: invalidate,
    }),
    downloadAttachment,
  }
}
