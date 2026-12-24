'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/config/query'
import type { TicketPriority, TicketStatus, UserRole } from '@/lib/types'
import { getAuditLogs, type AuditFilters } from '@/services/audit.service'
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  getUsers,
  updateCategory,
  updateTag,
  updateUserRole,
} from '@/services/catalog.service'
import {
  assignTicket,
  updateTicket,
  updateTicketPriority,
  updateTicketStatus,
  type UpdateTicketParams,
} from '@/services/ticket.service'

export const useAdminUsers = (role?: UserRole | 'all', enabled = true) => {
  const resolvedRole = role && role !== 'all' ? role : undefined
  return useQuery({
    queryKey: queryKeys.users(resolvedRole),
    queryFn: () => getUsers(resolvedRole),
    enabled,
  })
}

export const useUpdateUserRoleMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: UserRole }) =>
      updateUserRole(id, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
    },
  })
}

export const useCategoryMutations = () => {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.categories })
    void queryClient.invalidateQueries({ queryKey: ['tickets'] })
    void queryClient.invalidateQueries({ queryKey: ['audit'] })
  }

  return {
    create: useMutation({
      mutationFn: (params: { name: string; description: string | null }) =>
        createCategory(params),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({
        id,
        name,
        description,
      }: {
        id: number
        name?: string
        description?: string | null
      }) => updateCategory(id, { name, description }),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: number) => deleteCategory(id),
      onSuccess: invalidate,
    }),
  }
}

export const useTagMutations = () => {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tags })
    void queryClient.invalidateQueries({ queryKey: ['tickets'] })
    void queryClient.invalidateQueries({ queryKey: ['audit'] })
  }

  return {
    create: useMutation({
      mutationFn: (name: string) => createTag(name),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, name }: { id: number; name: string }) =>
        updateTag(id, name),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: number) => deleteTag(id),
      onSuccess: invalidate,
    }),
  }
}

export const useAdminTicketMutations = () => {
  const queryClient = useQueryClient()
  const invalidate = (id?: number) => {
    if (id !== undefined) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id) })
    }
    void queryClient.invalidateQueries({ queryKey: ['tickets'] })
    void queryClient.invalidateQueries({ queryKey: ['audit'] })
  }

  return {
    edit: useMutation({
      mutationFn: ({
        id,
        params,
      }: {
        id: number
        params: UpdateTicketParams
      }) => updateTicket(id, params),
      onSuccess: (_, vars) => invalidate(vars.id),
    }),
    status: useMutation({
      mutationFn: ({ id, status }: { id: number; status: TicketStatus }) =>
        updateTicketStatus(id, status),
      onSuccess: (_, vars) => invalidate(vars.id),
    }),
    priority: useMutation({
      mutationFn: ({
        id,
        priority,
      }: {
        id: number
        priority: TicketPriority
      }) => updateTicketPriority(id, priority),
      onSuccess: (_, vars) => invalidate(vars.id),
    }),
    assign: useMutation({
      mutationFn: ({ id, executorId }: { id: number; executorId: number }) =>
        assignTicket(id, executorId),
      onSuccess: (_, vars) => invalidate(vars.id),
    }),
  }
}

export const useAuditLogs = (filters: AuditFilters, enabled = true) =>
  useQuery({
    queryKey: queryKeys.audit(filters),
    queryFn: () => getAuditLogs(filters),
    enabled,
  })
