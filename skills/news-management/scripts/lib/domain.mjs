import { randomUUID } from 'node:crypto'

import { PROTOCOL_VERSION, localError } from './capability-bridge.mjs'

export const NEWS_SDK = '@sdkwork/news-app-sdk'
export const NEWS_BACKEND_SDK = '@sdkwork/news-backend-sdk'
export const KB_SDK = '@sdkwork/knowledgebase-app-sdk'
export const NEWS_SKILL_USER = 'content-operator'
export const NEWS_CATEGORY = 'news'
export const DEFAULT_NEWS_SPACE_NAME = '新闻'
export const SETUP_GUIDE_REFERENCE = 'references/user-configuration.md'
export const SPACE_CATEGORY_CODE_PATTERN = /^[a-z][a-z0-9_-]{0,63}$/u
export const SESSION_LEVEL_STATUSES = new Set([
  'auth-required',
  'context-required',
  'permission-denied',
  'grant-invalid',
  'insufficient-balance',
  'quota-exceeded',
])

export class InputError extends Error {
  constructor(code, message, details) {
    super(message)
    this.code = code
    this.details = details
  }
}

export function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function readInputObject(raw, allowedKeys) {
  if (!object(raw)) throw new InputError('news.input_must_be_object', 'Standard input must be one JSON object.')
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.includes(key)) throw new InputError('news.unknown_field', `Unknown input field: ${key}`, { field: key })
  }
  return raw
}

export function requiredText(input, key, code = 'news.missing_field') {
  if (typeof input[key] !== 'string' || input[key].trim() === '') {
    throw new InputError(code, `${key} must be a non-empty string.`, { field: key })
  }
  return input[key].trim()
}

export function optionalText(input, key) {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'string') throw new InputError('news.invalid_field', `${key} must be a string.`, { field: key })
  return value.trim() === '' ? undefined : value.trim()
}

export function optionalBoolean(input, key) {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'boolean') throw new InputError('news.invalid_field', `${key} must be a boolean.`, { field: key })
  return value
}

export function optionalEnum(input, key, allowed) {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new InputError('news.invalid_field', `${key} is not an allowed value.`, { field: key })
  }
  return value
}

export function optionalInteger(input, key, { min, max } = {}) {
  const value = input[key]
  if (value === undefined) return undefined
  if (!Number.isInteger(value) || (min !== undefined && value < min) || (max !== undefined && value > max)) {
    throw new InputError('news.invalid_field', `${key} must be an integer${min === undefined ? '' : ` from ${min}`}${max === undefined ? '' : ` to ${max}`}.`, { field: key })
  }
  return value
}

export function optionalNumber(input, key, { min, max } = {}) {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'number' || !Number.isFinite(value) || (min !== undefined && value < min) || (max !== undefined && value > max)) {
    throw new InputError('news.invalid_field', `${key} must be a number within its allowed range.`, { field: key })
  }
  return value
}

export function optionalCategoryCode(input, key = 'category') {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'string') {
    throw new InputError('news.invalid_category', `${key} must be a category code string.`, { field: key })
  }
  const normalized = value.trim().toLowerCase()
  if (!SPACE_CATEGORY_CODE_PATTERN.test(normalized)) {
    throw new InputError('news.invalid_category', `${key} must be a valid knowledge space category code.`, { field: key })
  }
  return normalized
}

export function optionalHttpUrl(input, key) {
  const value = input[key]
  if (value === undefined) return undefined
  if (typeof value !== 'string' || value.trim() === '') {
    throw new InputError('news.invalid_url', `${key} must be an http or https URL.`, { field: key })
  }
  let parsed
  try {
    parsed = new URL(value.trim())
  } catch {
    throw new InputError('news.invalid_url', `${key} must be an http or https URL.`, { field: key })
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new InputError('news.invalid_url', `${key} must be an http or https URL.`, { field: key })
  }
  return parsed.href
}

export function pageOptions(input) {
  return {
    ...(optionalText(input, 'cursor') === undefined ? {} : { cursor: optionalText(input, 'cursor') }),
    ...(optionalInteger(input, 'pageSize', { min: 1, max: 200 }) === undefined ? {} : { pageSize: optionalInteger(input, 'pageSize', { min: 1, max: 200 }) }),
  }
}

export function pollOptions(input) {
  const value = input.poll
  if (value === undefined) return { timeoutSeconds: 120, intervalSeconds: 2 }
  if (!object(value)) throw new InputError('news.invalid_field', 'poll must be an object.', { field: 'poll' })
  for (const key of Object.keys(value)) {
    if (key !== 'timeoutSeconds' && key !== 'intervalSeconds') {
      throw new InputError('news.unknown_field', `Unknown poll field: ${key}`, { field: `poll.${key}` })
    }
  }
  const timeout = value.timeoutSeconds ?? 120
  const interval = value.intervalSeconds ?? 2
  if (typeof timeout !== 'number' || !Number.isFinite(timeout) || timeout < 1 || timeout > 600) {
    throw new InputError('news.invalid_field', 'poll.timeoutSeconds must be from 1 to 600.', { field: 'poll.timeoutSeconds' })
  }
  if (typeof interval !== 'number' || !Number.isFinite(interval) || interval < 0.5 || interval > 15) {
    throw new InputError('news.invalid_field', 'poll.intervalSeconds must be from 0.5 to 15.', { field: 'poll.intervalSeconds' })
  }
  return { timeoutSeconds: timeout, intervalSeconds: interval }
}

function userOutcome(response) {
  if (response.status === 'auth-required' || response.status === 'context-required') return true
  const code = typeof response.error?.code === 'string' ? response.error.code : ''
  return code.startsWith('skill_user.') || code === 'iam.login_required'
}

export function withUserGuidance(response) {
  if (response.status === 'ok') return response
  const responseCode = typeof response.error?.code === 'string' ? response.error.code : ''
  if (responseCode === 'generation.invalid_input') {
    return {
      ...response,
      status: 'unavailable',
      error: {
        ...response.error,
        code: 'capability.host_target_unregistered',
        message: 'The host capability bridge does not register this SDK operation set. Register the host capability handler or use the approved admin surface; do not call raw HTTP.',
        retryable: false,
        details: {
          ...(response.error.details ?? {}),
          skillUser: NEWS_SKILL_USER,
          setupGuide: SETUP_GUIDE_REFERENCE,
          hostCode: responseCode,
        },
      },
    }
  }
  if (!userOutcome(response)) return response
  return {
    ...response,
    error: {
      ...response.error,
      details: {
        ...(response.error.details ?? {}),
        skillUser: NEWS_SKILL_USER,
        setupGuide: SETUP_GUIDE_REFERENCE,
      },
    },
  }
}

export function success(result) {
  return { protocolVersion: PROTOCOL_VERSION, requestId: randomUUID(), status: 'ok', result }
}

export function errorWithContext(response, context) {
  if (response.status === 'ok') return response
  return {
    ...response,
    error: { ...response.error, details: { ...(response.error.details ?? {}), ...context } },
  }
}

export function normalizeNewsItem(raw) {
  if (!object(raw)) return undefined
  return {
    ...(typeof raw.id === 'string' ? { id: raw.id } : {}),
    ...(typeof raw.title === 'string' ? { title: raw.title } : {}),
    ...(typeof raw.summary === 'string' ? { summary: raw.summary } : {}),
    ...(typeof raw.body === 'string' ? { body: raw.body } : {}),
    ...(typeof raw.slug === 'string' ? { slug: raw.slug } : {}),
    ...(typeof raw.status === 'string' ? { status: raw.status } : {}),
    ...(typeof raw.authorName === 'string' ? { authorName: raw.authorName } : {}),
    ...(Array.isArray(raw.tags) ? { tags: raw.tags.filter((tag) => typeof tag === 'string') } : {}),
    ...(typeof raw.publishedAt === 'string' ? { publishedAt: raw.publishedAt } : {}),
    ...(typeof raw.scheduledFor === 'string' ? { scheduledFor: raw.scheduledFor } : {}),
    ...(typeof raw.updatedAt === 'string' ? { updatedAt: raw.updatedAt } : {}),
    ...(typeof raw.categoryId === 'string' ? { categoryId: raw.categoryId } : {}),
    ...(Number.isFinite(raw.estimatedReadMinutes) ? { estimatedReadMinutes: raw.estimatedReadMinutes } : {}),
    ...(Number.isFinite(raw.priority) ? { priority: raw.priority } : {}),
    ...(raw.featured === true ? { featured: true } : {}),
  }
}

export function normalizeSearchResult(raw) {
  if (!object(raw) || !object(raw.item)) return undefined
  return {
    item: normalizeNewsItem(raw.item),
    ...(Number.isFinite(raw.score) ? { score: raw.score } : {}),
    ...(typeof raw.highlight === 'string' ? { highlight: raw.highlight } : {}),
  }
}

export function validatePage(result, code = 'news.invalid_page_response') {
  if (!object(result) || !Array.isArray(result.items)) {
    return { response: localError('failed', code, 'The service returned an invalid list response.') }
  }
  if (result.pageInfo !== undefined && !object(result.pageInfo)) {
    return { response: localError('failed', code, 'The service returned an invalid pageInfo.') }
  }
  return { result }
}

export function validateItem(result, code = 'news.invalid_item_response') {
  if (!object(result)) {
    return { response: localError('failed', code, 'The service returned an invalid item response.') }
  }
  return { result }
}
