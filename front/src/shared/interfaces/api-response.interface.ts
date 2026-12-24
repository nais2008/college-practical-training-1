export type ApiOkResponse<T> = {
  status: string
  data: T
  message?: string
}

export type ApiErrorResponse = {
  status?: string
  message?: string
  data?: unknown
}
