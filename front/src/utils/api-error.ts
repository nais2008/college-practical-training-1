import axios from 'axios'

type ErrorPayload = {
  message?: unknown
  data?: unknown
  status?: unknown
}

const stringifyErrorValue = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(stringifyErrorValue).join(', ')

  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${stringifyErrorValue(item)}`)
      .join('; ')
  }

  return String(value ?? '')
}

export const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<ErrorPayload>(error)) {
    const payload = error.response?.data
    const message =
      typeof payload?.message === 'string' ? payload.message.trim() : ''
    const details = stringifyErrorValue(payload?.data).trim()
    const isGenericMessage =
      !message ||
      ['bad request', 'unprocessable entity', 'request failed'].includes(
        message.toLowerCase(),
      )

    if (details) {
      return isGenericMessage ? details : `${message}: ${details}`
    }

    if (message && !isGenericMessage) return message

    if (error.response?.status) {
      return `${fallback} (HTTP ${error.response.status})`
    }
  }

  return fallback
}
