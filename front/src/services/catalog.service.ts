import apiClient from '@/api/axios'
import { API_ENDPOINTS } from '@/constants/api-endpoints'
import type { ApiOkResponse } from '@/shared/interfaces/api-response.interface'
import type { Category, Tag, User, UserRole } from '@/lib/types'

export const getCategories = async () => {
  const response = await apiClient.get<ApiOkResponse<Category[]>>(
    API_ENDPOINTS.CATEGORIES.list(),
  )
  return response.data.data
}

export const createCategory = async (
  params: Pick<Category, 'name' | 'description'>,
) => {
  const response = await apiClient.post<ApiOkResponse<Category>>(
    API_ENDPOINTS.CATEGORIES.list(),
    params,
  )
  return response.data.data
}

export const updateCategory = async (
  id: number,
  params: Partial<Pick<Category, 'name' | 'description'>>,
) => {
  const response = await apiClient.patch<ApiOkResponse<Category>>(
    API_ENDPOINTS.CATEGORIES.byId(id),
    params,
  )
  return response.data.data
}

export const deleteCategory = async (id: number) => {
  await apiClient.delete(API_ENDPOINTS.CATEGORIES.byId(id))
}

export const getTags = async () => {
  const response = await apiClient.get<ApiOkResponse<Tag[]>>(
    API_ENDPOINTS.TAGS.list(),
  )
  return response.data.data
}

export const createTag = async (name: string) => {
  const response = await apiClient.post<ApiOkResponse<Tag>>(
    API_ENDPOINTS.TAGS.list(),
    { name },
  )
  return response.data.data
}

export const updateTag = async (id: number, name: string) => {
  const response = await apiClient.patch<ApiOkResponse<Tag>>(
    API_ENDPOINTS.TAGS.byId(id),
    { name },
  )
  return response.data.data
}

export const deleteTag = async (id: number) => {
  await apiClient.delete(API_ENDPOINTS.TAGS.byId(id))
}

export const getUsers = async (role?: UserRole) => {
  const response = await apiClient.get<ApiOkResponse<User[]>>(
    API_ENDPOINTS.USERS.list(),
    { params: role ? { role } : undefined },
  )
  return response.data.data
}

export const updateUserRole = async (id: number, role: UserRole) => {
  // Backend PATCH /users/{user_id}/role dumps through OkUserResponseSchema,
  // so callers refetch the users list instead of relying on response.data.data.
  await apiClient.patch(API_ENDPOINTS.USERS.role(id), { role })
}
