'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { queryKeys } from '@/config/query'
import { getCategories, getTags, getUsers } from '@/services/catalog.service'
import type { UserRole } from '@/lib/types'

export const useCategories = () =>
  useQuery({ queryKey: queryKeys.categories, queryFn: getCategories })

export const useTags = () =>
  useQuery({ queryKey: queryKeys.tags, queryFn: getTags })

export const useExecutors = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.users('executor'),
    queryFn: () => getUsers('executor' as UserRole),
    enabled,
  })

export const useCatalogInvalidation = () => {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.categories })
    void queryClient.invalidateQueries({ queryKey: queryKeys.tags })
  }
}

export const useCatalogMutation = <T>(mutationFn: () => Promise<T>) => {
  const invalidate = useCatalogInvalidation()
  return useMutation({
    mutationFn,
    onSuccess: invalidate,
  })
}
