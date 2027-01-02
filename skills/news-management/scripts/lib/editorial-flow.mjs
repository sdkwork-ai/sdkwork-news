import { invokeCapability } from './capability-bridge.mjs'
import {
  InputError,
  NEWS_BACKEND_SDK,
  object,
  optionalBoolean,
  withUserGuidance,
} from './domain.mjs'

export const BACKEND_SURFACE = 'backend'

export async function invokeEditorial({ operationId, input }) {
  const response = await invokeCapability({
    sdk: NEWS_BACKEND_SDK,
    surface: BACKEND_SURFACE,
    operationId,
    input,
  })
  return response.status === 'ok' ? response : withUserGuidance(response)
}

export function requireConfirm(input, operationId) {
  if (optionalBoolean(input, 'confirm') !== true) {
    throw new InputError(
      'news.confirmation_required',
      `Editorial operation ${operationId} requires confirm: true after explicit user confirmation.`,
      { operationId },
    )
  }
}

export function requireBodyObject(input, key = 'body') {
  const value = input[key]
  if (!object(value)) throw new InputError('news.body_required', `${key} must be an object.`, { field: key })
  return value
}

export function isoDateTime(value, field, code = 'news.invalid_date_time', { requireZone = false } = {}) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InputError(code, `${field} must be an ISO date-time string.`, { field })
  }
  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) throw new InputError(code, `${field} must be an ISO date-time string.`, { field })
  if (requireZone && !/(?:Z|[+-]\d{2}:\d{2})$/u.test(value.trim())) {
    throw new InputError('news.timezone_required', `${field} must include a timezone (Z or +HH:MM).`, { field })
  }
  return { value: value.trim(), timestamp: parsed }
}

export function rejectUnknownFields(value, allowed, where) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new InputError('news.unknown_field', `Unknown field: ${key}`, { field: where === undefined ? key : `${where}.${key}` })
    }
  }
}
