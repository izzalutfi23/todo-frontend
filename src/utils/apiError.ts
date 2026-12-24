/**
 * Normalized API error shape produced by src/services/api.ts:
 * { status: boolean, message: string, data: unknown }
 *
 * These helpers keep pages from reading `err.response` directly.
 */

export interface NormalizedApiError {
  status?: boolean
  message?: string
  data?: unknown
}

export function isNormalizedApiError(value: unknown): value is NormalizedApiError {
  return typeof value === 'object' && value !== null && ('message' in value || 'data' in value)
}

function findMessage(value: unknown): string | null {
  if (typeof value === 'string') {
    return value.trim() || null
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const message = findMessage(item)
      if (message) return message
    }
    return null
  }

  if (typeof value === 'object' && value !== null) {
    for (const item of Object.values(value as Record<string, unknown>)) {
      const message = findMessage(item)
      if (message) return message
    }
  }

  return null
}

/**
 * Returns the most useful human-readable message.
 * Validation payloads (`data` map) are checked before the generic message.
 */
export function getApiError(err: unknown, fallback = 'Terjadi kendala. Coba lagi beberapa saat.'): string {
  if (!err) return fallback

  if (typeof err === 'string') {
    return err || fallback
  }

  if (isNormalizedApiError(err)) {
    const validationMessage = findMessage(err.data)
    if (validationMessage) return validationMessage

    if (typeof err.message === 'string' && err.message.trim()) {
      return err.message
    }
  }

  if (err instanceof Error && err.message) {
    return err.message
  }

  return fallback
}

/**
 * Flattens validation errors into { field: message }.
 * Backend may return: { email: ["Email sudah dipakai"] }.
 */
export function getFieldErrors(err: unknown): Record<string, string> {
  const result: Record<string, string> = {}

  if (!isNormalizedApiError(err) || !err.data || typeof err.data !== 'object' || Array.isArray(err.data)) {
    return result
  }

  for (const [field, value] of Object.entries(err.data as Record<string, unknown>)) {
    const message = findMessage(value)
    if (message) result[field] = message
  }

  return result
}
