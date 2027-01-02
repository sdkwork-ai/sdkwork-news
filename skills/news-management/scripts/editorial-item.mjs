#!/usr/bin/env node
import process from 'node:process'

import { emitResponse, localError, readJsonInput } from './lib/capability-bridge.mjs'
import {
  InputError,
  NEWS_SKILL_USER,
  object,
  optionalBoolean,
  optionalEnum,
  optionalInteger,
  optionalText,
  readInputObject,
  requiredText,
  success,
} from './lib/domain.mjs'
import { isoDateTime, invokeEditorial, rejectUnknownFields, requireConfirm, requireBodyObject } from './lib/editorial-flow.mjs'

const ACTIONS = new Set([
  'list', 'create', 'update', 'delete', 'publish', 'schedule', 'archive', 'feature', 'readiness',
  'versions-list', 'version-create', 'media-list', 'media-attach', 'media-delete',
  'metrics-list', 'metrics-retrieve', 'metrics-rebuild',
])
const ALLOWED = [
  'action', 'itemId', 'item', 'scheduledFor', 'media', 'mediaId', 'categoryId', 'q', 'status',
  'cursor', 'pageSize', 'body', 'confirm', 'overrideReadiness',
]
const ITEM_FIELDS = ['categoryId', 'slug', 'title', 'summary', 'body', 'authorName', 'priority', 'tags', 'sourceUrl']
const MEDIA_FIELDS = [
  'id', 'kind', 'source', 'uri', 'url', 'publicUrl', 'mimeType', 'sizeBytes', 'width', 'height',
  'durationSeconds', 'altText', 'title', 'metadata',
]
const MEDIA_KINDS = ['image', 'video', 'audio', 'voice', 'document', 'archive', 'other']
const MEDIA_SOURCES = ['drive', 'external_url', 'provider_asset', 'generated']
const CONFIRM_ACTIONS = new Set(['publish', 'schedule', 'archive', 'feature', 'delete', 'media-delete'])
const READINESS_FLAGS = { publish: 'canPublish', schedule: 'canSchedule', archive: 'canArchive', feature: 'canFeature' }

function normalizeItem(value, { requireTitle = false, requireAny = false, ensureSummary = false } = {}) {
  if (!object(value)) throw new InputError('news.item_required', 'item must be an object.', { field: 'item' })
  rejectUnknownFields(value, ITEM_FIELDS, 'item')
  const item = {}
  for (const key of ['categoryId', 'slug', 'title', 'summary', 'body', 'authorName']) {
    if (value[key] === undefined) continue
    if (typeof value[key] !== 'string') throw new InputError('news.invalid_field', `item.${key} must be a string.`, { field: `item.${key}` })
    item[key] = value[key].trim()
  }
  if (value.priority !== undefined) {
    if (!Number.isInteger(value.priority)) throw new InputError('news.invalid_field', 'item.priority must be an integer.', { field: 'item.priority' })
    item.priority = value.priority
  }
  if (value.tags !== undefined) {
    if (!Array.isArray(value.tags) || value.tags.some((tag) => typeof tag !== 'string')) {
      throw new InputError('news.invalid_field', 'item.tags must be an array of strings.', { field: 'item.tags' })
    }
    item.tags = value.tags.map((tag) => tag.trim()).filter((tag) => tag !== '')
  }
  if (value.sourceUrl !== undefined) {
    let parsed
    try {
      parsed = new URL(value.sourceUrl)
    } catch {
      throw new InputError('news.invalid_url', 'item.sourceUrl must be an http or https URL.', { field: 'item.sourceUrl' })
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new InputError('news.invalid_url', 'item.sourceUrl must be an http or https URL.', { field: 'item.sourceUrl' })
    }
    const marker = `Source: ${parsed.href}`
    const body = item.body === undefined ? '' : item.body
    if (!body.includes(parsed.href)) item.body = body.trim() === '' ? marker : `${body.trim()}\n\n${marker}`
  }
  if (requireTitle && (item.title === undefined || item.title === '')) {
    throw new InputError('news.title_required', 'item.title is required to create an item.', { field: 'item.title' })
  }
  if (ensureSummary && item.summary === undefined && item.body !== undefined) {
    item.summary = item.body.replace(/\s+/gu, ' ').slice(0, 280).trim()
  }
  if (requireAny && Object.keys(item).length === 0) {
    throw new InputError('news.item_empty', 'item must contain at least one supported field.', { field: 'item' })
  }
  return item
}

function normalizeMedia(value) {
  if (!object(value)) throw new InputError('news.media_required', 'media must be an object.', { field: 'media' })
  rejectUnknownFields(value, MEDIA_FIELDS, 'media')
  const kind = optionalEnum(value, 'kind', MEDIA_KINDS)
  const source = optionalEnum(value, 'source', MEDIA_SOURCES)
  if (kind === undefined) throw new InputError('news.media_kind_required', 'media.kind is required.', { field: 'media.kind' })
  if (source === undefined) throw new InputError('news.media_source_required', 'media.source is required.', { field: 'media.source' })
  const media = { kind, source }
  for (const key of ['id', 'uri', 'url', 'publicUrl', 'mimeType', 'altText', 'title']) {
    if (value[key] === undefined) continue
    if (typeof value[key] !== 'string') throw new InputError('news.invalid_field', `media.${key} must be a string.`, { field: `media.${key}` })
    media[key] = value[key].trim()
  }
  if (value.sizeBytes !== undefined) {
    if (typeof value.sizeBytes !== 'string' || !/^[0-9]+$/u.test(value.sizeBytes)) {
      throw new InputError('news.invalid_field', 'media.sizeBytes must be a decimal string.', { field: 'media.sizeBytes' })
    }
    media.sizeBytes = value.sizeBytes
  }
  for (const key of ['width', 'height']) {
    if (value[key] === undefined) continue
    if (!Number.isInteger(value[key]) || value[key] < 0) throw new InputError('news.invalid_field', `media.${key} must be a non-negative integer.`, { field: `media.${key}` })
    media[key] = value[key]
  }
  if (value.durationSeconds !== undefined) {
    if (typeof value.durationSeconds !== 'number' || !Number.isFinite(value.durationSeconds) || value.durationSeconds < 0) {
      throw new InputError('news.invalid_field', 'media.durationSeconds must be a non-negative number.', { field: 'media.durationSeconds' })
    }
    media.durationSeconds = value.durationSeconds
  }
  if (value.metadata !== undefined) {
    if (!object(value.metadata)) throw new InputError('news.invalid_field', 'media.metadata must be an object.', { field: 'media.metadata' })
    media.metadata = value.metadata
  }
  for (const key of ['url', 'publicUrl']) {
    if (media[key] === undefined) continue
    let parsed
    try { parsed = new URL(media[key]) } catch { throw new InputError('news.invalid_url', `media.${key} must be an http or https URL.`, { field: `media.${key}` }) }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new InputError('news.invalid_url', `media.${key} must be an http or https URL.`, { field: `media.${key}` })
  }
  if (source === 'external_url' && media.url === undefined && media.publicUrl === undefined) {
    throw new InputError('news.media_url_required', 'media.url or media.publicUrl is required for external_url.', { field: 'media.url' })
  }
  if (kind === 'image' && (media.altText === undefined || media.altText.trim() === '')) {
    throw new InputError('news.media_alt_text_required', 'media.altText is required for image media.', { field: 'media.altText' })
  }
  return media
}

function buildRequest(action, input) {
  const itemId = () => requiredText(input, 'itemId', 'news.item_id_required')
  switch (action) {
    case 'list': {
      const categoryId = optionalText(input, 'categoryId')
      const q = optionalText(input, 'q')
      const status = optionalText(input, 'status')
      return { operationId: 'items.management.list', input: { query: { ...(categoryId === undefined ? {} : { categoryId }), ...(q === undefined ? {} : { q }), ...(status === undefined ? {} : { status }) } } }
    }
    case 'create':
      return { operationId: 'items.create', input: { body: normalizeItem(input.item, { requireTitle: true, ensureSummary: true }) } }
    case 'update':
      return { operationId: 'items.update', input: { path: { itemId: itemId() }, body: normalizeItem(input.item, { requireAny: true }) } }
    case 'delete':
      return { operationId: 'items.delete', input: { path: { itemId: itemId() } } }
    case 'publish':
      return { operationId: 'items.publish', input: { path: { itemId: itemId() } } }
    case 'schedule': {
      const scheduledFor = requiredText(input, 'scheduledFor', 'news.scheduled_for_required')
      const when = isoDateTime(scheduledFor, 'scheduledFor', 'news.invalid_scheduled_for')
      if (!/(?:Z|[+-]\d{2}:\d{2})$/u.test(when.value)) {
        throw new InputError('news.schedule_timezone_required', 'scheduledFor must include a timezone (Z or +HH:MM).', { field: 'scheduledFor' })
      }
      if (when.timestamp <= Date.now()) throw new InputError('news.schedule_time_must_be_future', 'scheduledFor must be in the future.', { field: 'scheduledFor' })
      return { operationId: 'items.schedule', input: { path: { itemId: itemId() }, body: { scheduledFor: when.value } } }
    }
    case 'archive':
      return { operationId: 'items.archive', input: { path: { itemId: itemId() } } }
    case 'feature':
      return { operationId: 'items.feature', input: { path: { itemId: itemId() } } }
    case 'readiness':
      return { operationId: 'items.editorialReadiness.retrieve', input: { path: { itemId: itemId() } } }
    case 'versions-list':
      return { operationId: 'items.versions.list', input: { path: { itemId: itemId() } } }
    case 'version-create':
      return { operationId: 'items.versions.create', input: { path: { itemId: itemId() }, body: normalizeItem(input.item, { requireAny: true }) } }
    case 'media-list':
      return { operationId: 'items.media.list', input: { path: { itemId: itemId() } } }
    case 'media-attach':
      return { operationId: 'items.media.create', input: { path: { itemId: itemId() }, body: normalizeMedia(input.media) } }
    case 'media-delete':
      return { operationId: 'items.media.delete', input: { path: { itemId: itemId(), mediaId: requiredText(input, 'mediaId', 'news.media_id_required') } } }
    case 'metrics-list': {
      const cursor = optionalText(input, 'cursor')
      const pageSize = optionalInteger(input, 'pageSize', { min: 1, max: 200 })
      return { operationId: 'items.metrics.list', input: { query: { ...(cursor === undefined ? {} : { cursor }), ...(pageSize === undefined ? {} : { pageSize }) } } }
    }
    case 'metrics-retrieve':
      return { operationId: 'items.metrics.retrieve', input: { path: { itemId: itemId() } } }
    case 'metrics-rebuild':
      return { operationId: 'items.metrics.rebuild', input: { body: input.body === undefined ? {} : requireBodyObject(input, 'body') } }
    default:
      throw new InputError('news.invalid_action', `action must be one of: ${[...ACTIONS].join(', ')}`, { field: 'action' })
  }
}

async function main() {
  if (process.argv.includes('--help')) {
    process.stdout.write('Manages the SDKWork News editorial item lifecycle (list/create/update/delete/publish/schedule/archive/feature/readiness/versions/media/metrics). Reads one JSON object on stdin. High-risk transitions require confirm: true and a passing readiness check.\n')
    return
  }
  let raw
  try {
    raw = await readJsonInput()
  } catch {
    emitResponse(localError('invalid-input', 'protocol.invalid_json', 'Standard input must be one JSON object.'))
    return
  }
  try {
    const input = readInputObject(raw, ALLOWED)
    const action = optionalEnum(input, 'action', [...ACTIONS]) ?? 'list'
    const request = buildRequest(action, input)
    if (CONFIRM_ACTIONS.has(action)) requireConfirm(input, request.operationId)
    const readinessFlag = READINESS_FLAGS[action]
    if (readinessFlag !== undefined && optionalBoolean(input, 'overrideReadiness') !== true) {
      const itemId = requiredText(input, 'itemId', 'news.item_id_required')
      const readinessResponse = await invokeEditorial({ operationId: 'items.editorialReadiness.retrieve', input: { path: { itemId } } })
      if (readinessResponse.status !== 'ok') {
        emitResponse(readinessResponse)
        return
      }
      const readiness = readinessResponse.result
      if (!object(readiness) || readiness.ready !== true || readiness[readinessFlag] !== true) {
        emitResponse(localError('conflict', 'news.editorial_not_ready', `Editorial readiness blocks ${action}: ${readinessFlag} is not true.`, false, { operationId: request.operationId, readiness }))
        return
      }
    }
    const response = await invokeEditorial(request)
    if (response.status !== 'ok') {
      emitResponse(response)
      return
    }
    emitResponse(success({ skillUser: NEWS_SKILL_USER, action, operationId: request.operationId, data: response.result }))
  } catch (error) {
    if (error instanceof InputError) {
      emitResponse(localError('invalid-input', error.code, error.message, false, error.details))
      return
    }
    emitResponse(localError('failed', 'news.editorial_item_failed', 'The news editorial item script could not complete.'))
  }
}

main().catch(() => {})
